import pandas as pd
import numpy as np
from data_processor import format_inr

def generate_recommendations(df, city, locality, budget, prop_type, bhk, min_area, purpose):
    if df is None or df.empty:
        return []
        
    # Filter properties in same city
    candidates = df[df["City"].str.lower() == city.lower()].copy()
    
    if candidates.empty:
        return []
        
    scores = []
    for idx, row in candidates.iterrows():
        reasons = []
        
        # 1. Budget Scoring
        price = row["Price_Lakhs"]
        if price <= budget:
            budget_score = 100
            reasons.append("Under budget")
        else:
            pct_over = (price - budget) / budget
            budget_score = max(0, 100 - (pct_over * 200))
            if budget_score < 70:
                reasons.append(f"Exceeds budget by {int(pct_over * 100)}%")
            else:
                reasons.append("Slightly over budget")
                
        # 2. Locality scoring
        loc_score = 100
        if locality:
            if row["Locality"].lower() == locality.lower():
                loc_score = 100
                reasons.append("Exact preferred locality")
            else:
                loc_score = 45
                reasons.append(f"Alternative locality ({row['Locality']})")
        else:
            loc_score = 100
                
        # 3. BHK scoring
        bhk_score = 100
        if bhk:
            diff = abs(row["BHK"] - bhk)
            if diff == 0:
                bhk_score = 100
                reasons.append(f"Exact {bhk} BHK layout")
            elif diff == 1:
                bhk_score = 55
                reasons.append(f"Alternative {row['BHK']} BHK layout")
            else:
                bhk_score = 10
                reasons.append("BHK discrepancy")
                
        # 4. Area scoring
        area_score = 100
        if min_area:
            if row["Area_SqFt"] >= min_area:
                area_score = 100
                reasons.append("Meets minimum size requirements")
            else:
                diff_pct = (min_area - row["Area_SqFt"]) / min_area
                area_score = max(0, 100 - (diff_pct * 150))
                reasons.append("Smaller than preferred size")
                
        # 5. Property type scoring
        type_score = 100
        if prop_type:
            if row["Property_Type"].lower() == prop_type.lower():
                type_score = 100
            else:
                type_score = 40
                
        # 6. Purpose weightings
        purpose_score = 100
        explanation = ""
        if purpose.lower() == "living":
            age = row["Property_Age"]
            age_factor = max(50, 100 - (age * 3.5))
            
            furnishing = row["Furnishing"]
            furnishing_factor = 100 if furnishing == "Fully Furnished" else (85 if furnishing == "Semi-Furnished" else 65)
            
            purpose_score = (age_factor * 0.6) + (furnishing_factor * 0.4)
            
            details_list = []
            if age <= 3:
                details_list.append("newer construction (low maintenance)")
            if furnishing == "Fully Furnished":
                details_list.append("ready furnished setup")
            if row["Bathrooms"] >= row["BHK"]:
                details_list.append("excellent bathroom count")
                
            exp_detail = ", with ".join(details_list)
            exp_detail = f" with {exp_detail}" if exp_detail else ""
            
            explanation = f"Highly suitable for family living in {row['Locality']}. It offers a spacious {row['BHK']} BHK layout{exp_detail}, and aligns with your budget requirements."
        else: # Investment
            rate_sqft = (row["Price_Lakhs"] * 100000) / row["Area_SqFt"]
            city_rates = {"Bangalore": 9000, "Mumbai": 25000, "Delhi NCR": 12000, "Pune": 8000, "Hyderabad": 7500, "Chennai": 8500}
            avg_rate = city_rates.get(row["City"], 10000)
            
            rate_ratio = rate_sqft / avg_rate
            if rate_ratio < 0.9:
                rate_score = 100
                reasons.append("Attractive rate per sqft")
            elif rate_ratio > 1.3:
                rate_score = 50
            else:
                rate_score = 80
                
            locality_multipliers = {
                "Bangalore": {"Indiranagar": 1.6, "Whitefield": 0.95, "Koramangala": 1.5, "HSR Layout": 1.25, "Electronic City": 0.65},
                "Mumbai": {"Bandra": 2.3, "Worli": 2.6, "Andheri": 1.45, "Thane": 0.85, "Navi Mumbai": 0.75},
                "Delhi NCR": {"Connaught Place": 2.8, "Saket": 1.6, "Noida": 0.8, "Gurgaon": 1.5, "Dwarka": 0.95},
                "Pune": {"Koregaon Park": 1.75, "Kothrud": 1.2, "Baner": 1.05, "Hinjewadi": 0.8, "Wakad": 0.75},
                "Hyderabad": {"Jubilee Hills": 2.2, "Banjara Hills": 2.0, "Gachibowli": 1.15, "Madhapur": 1.25, "Kondapur": 0.95},
                "Chennai": {"Adyar": 1.55, "T-Nagar": 1.65, "Anna Nagar": 1.4, "Velachery": 1.0, "OMR": 0.75}
            }
            mult = locality_multipliers.get(row["City"], {}).get(row["Locality"], 1.0)
            loc_multiplier_score = min(100, int(mult * 45))
            
            purpose_score = (rate_score * 0.5) + (loc_multiplier_score * 0.5)
            
            apprec_type = "high capital appreciation" if mult >= 1.3 else "stable rental yield"
            explanation = f"Recommended as an investment asset. Located in {row['Locality']} ({apprec_type} market) with an entry rate of ₹ {int(rate_sqft):,}/sqft. The budget alignment and size offer strong rentability and liquidation ease."
            
        total_suitability = (budget_score * 0.35) + (loc_score * 0.20) + (bhk_score * 0.15) + (area_score * 0.10) + (type_score * 0.10) + (purpose_score * 0.10)
        total_suitability = round(total_suitability, 1)
        
        highlights = [r for r in reasons if "budget" in r or "locality" in r or "size" in r or "rate" in r]
        if not highlights:
            highlights = reasons[:2]
            
        scores.append({
            "Property_ID": row["Property_ID"],
            "Title": row["Title"],
            "City": row["City"],
            "Locality": row["Locality"],
            "Area_SqFt": int(row["Area_SqFt"]),
            "BHK": int(row["BHK"]),
            "Bathrooms": int(row["Bathrooms"]),
            "Furnishing": row["Furnishing"],
            "Property_Age": int(row["Property_Age"]),
            "Property_Type": row["Property_Type"],
            "Price_Lakhs": float(row["Price_Lakhs"]),
            "Price_Formatted": format_inr(row["Price_Lakhs"]),
            "Rate_SqFt": int((row["Price_Lakhs"] * 100000) / row["Area_SqFt"]),
            "Suitability_Score": total_suitability,
            "Explanation": explanation,
            "Highlights": ", ".join(highlights[:2])
        })
        
    scores = sorted(scores, key=lambda x: x["Suitability_Score"], reverse=True)
    return scores[:5]

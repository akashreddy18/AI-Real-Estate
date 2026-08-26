import pandas as pd
import numpy as np
import joblib
import os
from data_processor import format_inr

MODEL_PATH = "real_estate_model.joblib"

def load_model():
    if os.path.exists(MODEL_PATH):
        try:
            model = joblib.load(MODEL_PATH)
            return model
        except Exception as e:
            print(f"Error loading real_estate_model.joblib: {str(e)}")
            return None
    return None

def predict_property_price(model, features_dict):
    if model is None:
        return None
        
    input_df = pd.DataFrame([features_dict])
    
    # Run prediction
    predicted_lakhs = float(model.predict(input_df)[0])
    predicted_lakhs = round(predicted_lakhs, 2)
    
    # Compute confidence intervals (+/- 8% error scatter)
    low_lakhs = round(predicted_lakhs * 0.92, 2)
    high_lakhs = round(predicted_lakhs * 1.08, 2)
    
    area = features_dict.get("Area_SqFt", 1000)
    price_per_sqft = int((predicted_lakhs * 100000) / area)
    
    return {
        "predicted_lakhs": predicted_lakhs,
        "predicted_formatted": format_inr(predicted_lakhs),
        "price_per_sqft": price_per_sqft,
        "price_per_sqft_formatted": f"₹ {price_per_sqft:,} / sqft",
        "range_low_lakhs": low_lakhs,
        "range_high_lakhs": high_lakhs,
        "range_formatted": f"{format_inr(low_lakhs)} - {format_inr(high_lakhs)}"
    }

def get_similar_properties(properties_df, city, locality, bhk, predicted_lakhs):
    if properties_df is None or properties_df.empty:
        return []
        
    # Query properties in the same city and locality with similar BHK
    sim_df = properties_df[
        (properties_df["City"] == city) & 
        (properties_df["Locality"] == locality) & 
        (properties_df["BHK"].isin([bhk - 1, bhk, bhk + 1]))
    ]
    
    # Fallback to city + bhk if micro-market is empty
    if sim_df.empty:
        sim_df = properties_df[
            (properties_df["City"] == city) & 
            (properties_df["BHK"] == bhk)
        ]
        
    # Take 3 closest in price
    sim_df = sim_df.iloc[(sim_df["Price_Lakhs"] - predicted_lakhs).abs().argsort()[:3]]
    
    similar = []
    for _, prop in sim_df.iterrows():
        similar.append({
            "Title": prop["Title"],
            "Area_SqFt": int(prop["Area_SqFt"]),
            "BHK": int(prop["BHK"]),
            "Bathrooms": int(prop["Bathrooms"]),
            "Furnishing": prop["Furnishing"],
            "Price_Formatted": format_inr(prop["Price_Lakhs"]),
            "Price_Lakhs": float(prop["Price_Lakhs"])
        })
        
    return similar

def explain_prediction_factors(city, locality, area, bhk, bathrooms, furnishing, age, prop_type):
    factors = []
    
    locality_multipliers = {
        "Bangalore": {"Indiranagar": 1.6, "Whitefield": 0.95, "Koramangala": 1.5, "HSR Layout": 1.25, "Electronic City": 0.65},
        "Mumbai": {"Bandra": 2.3, "Worli": 2.6, "Andheri": 1.45, "Thane": 0.85, "Navi Mumbai": 0.75},
        "Delhi NCR": {"Connaught Place": 2.8, "Saket": 1.6, "Noida": 0.8, "Gurgaon": 1.5, "Dwarka": 0.95},
        "Pune": {"Koregaon Park": 1.75, "Kothrud": 1.2, "Baner": 1.05, "Hinjewadi": 0.8, "Wakad": 0.75},
        "Hyderabad": {"Jubilee Hills": 2.2, "Banjara Hills": 2.0, "Gachibowli": 1.15, "Madhapur": 1.25, "Kondapur": 0.95},
        "Chennai": {"Adyar": 1.55, "T-Nagar": 1.65, "Anna Nagar": 1.4, "Velachery": 1.0, "OMR": 0.75}
    }
    
    mult = locality_multipliers.get(city, {}).get(locality, 1.0)
    
    # 1. Location factor explanation
    if mult >= 1.5:
        factors.append({
            "type": "positive",
            "icon": "fa-location-dot",
            "label": "Premium Location Accent",
            "desc": f"The property is in {locality}, one of {city}'s most prestigious and high-value micro-markets, generating a premium valuation (~{int((mult-1)*100)}% above city baseline)."
        })
    elif mult <= 0.85:
        factors.append({
            "type": "negative",
            "icon": "fa-location-dot",
            "label": "Economical Location",
            "desc": f"Located in {locality}, a cost-efficient area offering standard, affordable rates per square foot (~{int((1-mult)*100)}% below city baseline)."
        })
    else:
        factors.append({
            "type": "neutral",
            "icon": "fa-location-dot",
            "label": "Standard Micro-market",
            "desc": f"Rates in {locality} represent standard regional market rates for {city}."
        })
        
    # 2. Area factor explanation
    if area >= 2000:
        factors.append({
            "type": "positive",
            "icon": "fa-maximize",
            "label": "Generous Spacing",
            "desc": f"A large area size of {int(area)} sqft is the primary physical price driver, increasing total asset cost."
        })
    elif area < 850:
        factors.append({
            "type": "negative",
            "icon": "fa-maximize",
            "label": "Compact Footprint",
            "desc": f"A cozy footprint of {int(area)} sqft works as an effective cost-saver, lowering the total acquisition value."
        })
        
    # 3. Property Type explanation
    if prop_type == "Penthouse":
        factors.append({
            "type": "positive",
            "icon": "fa-building",
            "label": "Penthouse Multiplier",
            "desc": "Penthouses command high luxury status margins (~60% rate premium) due to superior floor height, exclusivity, and roof access."
        })
    elif prop_type == "Villa":
        factors.append({
            "type": "positive",
            "icon": "fa-house-chimney-window",
            "label": "Independent Land Premium",
            "desc": "Detached villas carry a private land footprint and exclusive design premium (~40% higher rate per sqft than apartments)."
        })
        
    # 4. Property Age factor explanation
    if age == 0:
        factors.append({
            "type": "positive",
            "icon": "fa-certificate",
            "label": "Zero Depreciation",
            "desc": "Ready-to-move brand new construction attracts premium value and zero renovation/wear-and-tear discounts."
        })
    elif age >= 8:
        dep = min(30, int(age * 1.5))
        factors.append({
            "type": "negative",
            "icon": "fa-hourglass-half",
            "label": "Age Depreciation",
            "desc": f"An age profile of {age} years contributes to an estimated structural depreciation discount of {dep}% compared to new launches."
        })
        
    # 5. Furnishing Status explanation
    if furnishing == "Fully Furnished":
        factors.append({
            "type": "positive",
            "icon": "fa-couch",
            "label": "Furnished Appended",
            "desc": "Pre-installed premium woodwork, electronics, and furnishings add an immediate capital value boost (~8% markup)."
        })
    elif furnishing == "Unfurnished":
        factors.append({
            "type": "negative",
            "icon": "fa-chair",
            "label": "Bare Shell Discount",
            "desc": "Unfurnished status lowers the immediate value (~8% discount) as it requires future capitalization for fit-outs."
        })
        
    return factors

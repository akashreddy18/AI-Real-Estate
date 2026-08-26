import pandas as pd
import numpy as np
import os

DATA_PATH = "properties.csv"

def load_data():
    if os.path.exists(DATA_PATH):
        try:
            df = pd.read_csv(DATA_PATH)
            return df
        except Exception as e:
            print(f"Error loading properties.csv: {str(e)}")
            return None
    return None

def format_inr(lakhs):
    if lakhs >= 100:
        crores = lakhs / 100.0
        return f"₹ {crores:.2f} Cr"
    else:
        return f"₹ {lakhs:.1f} Lakh"

def calculate_market_stats(df):
    if df is None or df.empty:
        return {}
        
    # 1. Price metrics per city
    city_stats = df.groupby("City").agg(
        avg_price_lakhs=("Price_Lakhs", "mean"),
        avg_area_sqft=("Area_SqFt", "mean"),
        count=("Property_ID", "count")
    ).reset_index()
    
    city_stats["avg_rate_sqft"] = round((city_stats["avg_price_lakhs"] * 100000) / city_stats["avg_area_sqft"], 2)
    city_stats["avg_price_lakhs"] = round(city_stats["avg_price_lakhs"], 2)
    city_stats["avg_area_sqft"] = round(city_stats["avg_area_sqft"], 1)
    
    city_data = city_stats.to_dict(orient="records")
    
    # 2. Distributions
    furnishing_dist = df["Furnishing"].value_counts().to_dict()
    
    bhk_dist = df["BHK"].value_counts().to_dict()
    bhk_dist = {str(k): int(v) for k, v in bhk_dist.items()}
    
    type_dist = df["Property_Type"].value_counts().to_dict()
    
    # 3. Global summary
    summary = {
        "total_listings": int(len(df)),
        "avg_price_formatted": format_inr(df["Price_Lakhs"].mean()),
        "avg_rate_sqft": int((df["Price_Lakhs"].mean() * 100000) / df["Area_SqFt"].mean()),
        "premium_percentage": round((df["Price_Lakhs"] > 200).sum() / len(df) * 100, 1)
    }
    
    # 4. Curated featured listings (one per city)
    featured = []
    for city in df["City"].unique():
        city_props = df[df["City"] == city]
        if not city_props.empty:
            prop = city_props.sample(1).iloc[0]
            featured.append({
                "Property_ID": prop["Property_ID"],
                "Title": prop["Title"],
                "City": prop["City"],
                "Locality": prop["Locality"],
                "Area_SqFt": int(prop["Area_SqFt"]),
                "BHK": int(prop["BHK"]),
                "Bathrooms": int(prop["Bathrooms"]),
                "Furnishing": prop["Furnishing"],
                "Property_Age": int(prop["Property_Age"]),
                "Property_Type": prop["Property_Type"],
                "Price_Lakhs": float(prop["Price_Lakhs"]),
                "Price_Formatted": format_inr(prop["Price_Lakhs"])
            })
            
    return {
        "summary": summary,
        "cities": city_data,
        "furnishing": furnishing_dist,
        "bhk": bhk_dist,
        "property_types": type_dist,
        "featured": featured
    }

def filter_listings(df, filters):
    if df is None:
        return pd.DataFrame()
        
    filtered_df = df.copy()
    
    # Extract criteria
    city = filters.get("city", "")
    locality = filters.get("locality", "")
    prop_type = filters.get("property_type", "")
    bhk = filters.get("bhk", "")
    furnishing = filters.get("furnishing", "")
    sort_param = filters.get("sort", "")
    
    min_price = filters.get("min_price")
    max_price = filters.get("max_price")
    min_area = filters.get("min_area")
    max_area = filters.get("max_area")
    
    # Apply conditions
    if city:
        filtered_df = filtered_df[filtered_df["City"].str.lower() == city.lower()]
    if locality:
        filtered_df = filtered_df[filtered_df["Locality"].str.lower() == locality.lower()]
    if prop_type:
        filtered_df = filtered_df[filtered_df["Property_Type"].str.lower() == prop_type.lower()]
    if bhk:
        filtered_df = filtered_df[filtered_df["BHK"] == int(bhk)]
    if furnishing:
        filtered_df = filtered_df[filtered_df["Furnishing"].str.lower() == furnishing.lower()]
        
    if min_price is not None:
        filtered_df = filtered_df[filtered_df["Price_Lakhs"] >= float(min_price)]
    if max_price is not None:
        filtered_df = filtered_df[filtered_df["Price_Lakhs"] <= float(max_price)]
        
    if min_area is not None:
        filtered_df = filtered_df[filtered_df["Area_SqFt"] >= float(min_area)]
    if max_area is not None:
        filtered_df = filtered_df[filtered_df["Area_SqFt"] <= float(max_area)]
        
    # Apply sorting
    if sort_param == "price-asc":
        filtered_df = filtered_df.sort_values("Price_Lakhs", ascending=True)
    elif sort_param == "price-desc":
        filtered_df = filtered_df.sort_values("Price_Lakhs", ascending=False)
    elif sort_param == "area-desc":
        filtered_df = filtered_df.sort_values("Area_SqFt", ascending=False)
    elif sort_param == "age-asc":
        filtered_df = filtered_df.sort_values("Property_Age", ascending=True)
        
    return filtered_df

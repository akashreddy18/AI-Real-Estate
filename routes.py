from flask import Blueprint, render_template, request, jsonify, current_app
import pandas as pd
import numpy as np
from data_processor import calculate_market_stats, filter_listings, format_inr
from prediction_engine import predict_property_price, explain_prediction_factors, get_similar_properties
from recommendation_engine import generate_recommendations

main_bp = Blueprint('main', __name__)

@main_bp.route("/")
def dashboard():
    return render_template("dashboard.html")

@main_bp.route("/listings")
def listings_page():
    return render_template("listings.html")

@main_bp.route("/predict")
def predict_page():
    return render_template("predict.html")

@main_bp.route("/recommendations")
def recommend_page():
    return render_template("recommend.html")

@main_bp.route("/api/localities", methods=["GET"])
def get_localities():
    properties_df = current_app.config.get('properties_df')
    if properties_df is None:
        return jsonify({"error": "Data not loaded"}), 500
        
    city = request.args.get("city", "")
    if not city:
        return jsonify({"error": "City parameter is required"}), 400
        
    filtered_df = properties_df[properties_df["City"].str.lower() == city.lower()]
    localities = sorted(filtered_df["Locality"].unique().tolist())
    
    return jsonify({"city": city, "localities": localities})

@main_bp.route("/api/market-stats", methods=["GET"])
def get_market_stats():
    properties_df = current_app.config.get('properties_df')
    if properties_df is None:
        return jsonify({"error": "Data not loaded"}), 500
        
    stats = calculate_market_stats(properties_df)
    return jsonify(stats)

@main_bp.route("/api/listings", methods=["GET"])
def get_listings():
    properties_df = current_app.config.get('properties_df')
    if properties_df is None:
        return jsonify({"error": "Data not loaded"}), 500
        
    # Gather query params
    filters = {
        "city": request.args.get("city", ""),
        "locality": request.args.get("locality", ""),
        "property_type": request.args.get("property_type", ""),
        "bhk": request.args.get("bhk", ""),
        "furnishing": request.args.get("furnishing", ""),
        "min_price": request.args.get("min_price", type=float),
        "max_price": request.args.get("max_price", type=float),
        "min_area": request.args.get("min_area", type=float),
        "max_area": request.args.get("max_area", type=float),
        "sort": request.args.get("sort", "")
    }
    
    page = request.args.get("page", 1, type=int)
    limit = request.args.get("limit", 12, type=int)
    
    # Filter and sort
    filtered_df = filter_listings(properties_df, filters)
    total_count = len(filtered_df)
    
    # Paginate results
    start_idx = (page - 1) * limit
    end_idx = start_idx + limit
    paginated_df = filtered_df.iloc[start_idx:end_idx]
    
    # Format properties listings
    listings = []
    for _, prop in paginated_df.iterrows():
        listings.append({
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
            "Price_Formatted": format_inr(prop["Price_Lakhs"]),
            "Rate_SqFt": int((prop["Price_Lakhs"] * 100000) / prop["Area_SqFt"])
        })
        
    total_pages = int(np.ceil(total_count / limit)) if total_count > 0 else 1
    all_cities = sorted(properties_df["City"].unique().tolist())
    
    return jsonify({
        "total": total_count,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
        "listings": listings,
        "cities": all_cities
    })

@main_bp.route("/api/predict", methods=["POST"])
def predict_price():
    model = current_app.config.get('model')
    properties_df = current_app.config.get('properties_df')
    
    if model is None:
        return jsonify({"error": "ML Model not trained or loaded. Please train the model first."}), 500
        
    try:
        data = request.get_json()
        
        # Extract features
        city = data.get("City")
        locality = data.get("Locality")
        area = float(data.get("Area_SqFt")) if data.get("Area_SqFt") else None
        bhk = int(data.get("BHK")) if data.get("BHK") else None
        bathrooms = int(data.get("Bathrooms")) if data.get("Bathrooms") else None
        furnishing = data.get("Furnishing")
        age = int(data.get("Property_Age")) if data.get("Property_Age") is not None else None
        prop_type = data.get("Property_Type")
        
        # Input Validation
        if not all([city, locality, furnishing, prop_type]) or area is None or bhk is None or bathrooms is None or age is None:
            return jsonify({"error": "Missing required fields"}), 400
            
        if area <= 0 or bhk <= 0 or bathrooms <= 0 or age < 0:
            return jsonify({"error": "Invalid numerical parameters"}), 400

        features_dict = {
            "City": city,
            "Locality": locality,
            "Area_SqFt": area,
            "BHK": bhk,
            "Bathrooms": bathrooms,
            "Furnishing": furnishing,
            "Property_Age": age,
            "Property_Type": prop_type
        }
        
        # Run prediction engine
        prediction = predict_property_price(model, features_dict)
        if prediction is None:
            return jsonify({"error": "Model prediction failed"}), 500
            
        # Get regional comparables
        similar_props = get_similar_properties(properties_df, city, locality, bhk, prediction["predicted_lakhs"])
        
        # Generate explanations for predictions
        prediction_factors = explain_prediction_factors(city, locality, area, bhk, bathrooms, furnishing, age, prop_type)
        
        # Merge response
        response = {**prediction, "similar_properties": similar_props, "factors": prediction_factors}
        return jsonify(response)
        
    except Exception as e:
        print(f"Error in prediction: {str(e)}")
        return jsonify({"error": f"Failed to calculate prediction: {str(e)}"}), 500

@main_bp.route("/api/recommend", methods=["POST"])
def get_recommendations_endpoint():
    properties_df = current_app.config.get('properties_df')
    if properties_df is None:
        return jsonify({"error": "Data not loaded"}), 500
        
    try:
        data = request.get_json()
        city = data.get("city")
        locality = data.get("locality", "")
        budget = float(data.get("budget", 0)) if data.get("budget") else 0
        prop_type = data.get("property_type", "")
        bhk = int(data.get("bhk", 0)) if data.get("bhk") else None
        min_area = float(data.get("min_area", 0)) if data.get("min_area") else None
        purpose = data.get("purpose", "Living")
        
        # Input Validation
        if not city or budget <= 0:
            return jsonify({"error": "City and Budget are required parameters"}), 400
            
        recommendations = generate_recommendations(
            properties_df, city, locality, budget, prop_type, bhk, min_area, purpose
        )
        
        return jsonify({"recommendations": recommendations})
        
    except Exception as e:
        print(f"Error in recommendation endpoint: {str(e)}")
        return jsonify({"error": f"Failed to calculate recommendations: {str(e)}"}), 500

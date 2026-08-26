import pandas as pd
import numpy as np
import random

# Set random seed for reproducibility
np.random.seed(42)
random.seed(42)

# Configuration parameters for Indian Real Estate Data
CITIES = ["Bangalore", "Mumbai", "Delhi NCR", "Pune", "Hyderabad", "Chennai"]

CITY_BASE_PRICES = {
    "Bangalore": 7500,     # Base price per sqft in INR
    "Mumbai": 24000,
    "Delhi NCR": 9500,
    "Pune": 6800,
    "Hyderabad": 6200,
    "Chennai": 7200
}

LOCALITIES = {
    "Bangalore": {
        "Indiranagar": 1.6,
        "Whitefield": 0.95,
        "Koramangala": 1.5,
        "HSR Layout": 1.25,
        "Electronic City": 0.65
    },
    "Mumbai": {
        "Bandra": 2.3,
        "Worli": 2.6,
        "Andheri": 1.45,
        "Thane": 0.85,
        "Navi Mumbai": 0.75
    },
    "Delhi NCR": {
        "Connaught Place": 2.8,
        "Saket": 1.6,
        "Noida": 0.8,
        "Gurgaon": 1.5,
        "Dwarka": 0.95
    },
    "Pune": {
        "Koregaon Park": 1.75,
        "Kothrud": 1.2,
        "Baner": 1.05,
        "Hinjewadi": 0.8,
        "Wakad": 0.75
    },
    "Hyderabad": {
        "Jubilee Hills": 2.2,
        "Banjara Hills": 2.0,
        "Gachibowli": 1.15,
        "Madhapur": 1.25,
        "Kondapur": 0.95
    },
    "Chennai": {
        "Adyar": 1.55,
        "T-Nagar": 1.65,
        "Anna Nagar": 1.4,
        "Velachery": 1.0,
        "OMR": 0.75
    }
}

# Add fallback or fix duplicates
LOCALITIES["Hyderabad"] = {
    "Jubilee Hills": 2.2,
    "Banjara Hills": 2.0,
    "Gachibowli": 1.15,
    "Madhapur": 1.25,
    "Kondapur": 0.95
}

PROPERTY_TYPES = {
    "Apartment": {"multiplier": 1.0, "prob": 0.65},
    "Villa": {"multiplier": 1.4, "prob": 0.15},
    "Independent House": {"multiplier": 1.1, "prob": 0.15},
    "Penthouse": {"multiplier": 1.6, "prob": 0.05}
}

FURNISHING_TYPES = {
    "Unfurnished": 0.92,
    "Semi-Furnished": 1.0,
    "Fully Furnished": 1.08
}

BUILDERS = ["Prestige", "DLF", "Lodha", "Godrej", "Sobha", "Tata", "Hiranandani", "Puravankara", "Kolte-Patil", "Brigade", "Omaxe", "L&T", "Shapoorji Pallonji"]
PROJECT_SUFFIXES = ["Heights", "Gardens", "Enclave", "Residency", "Plaza", "Greens", "Elite", "Grandeur", "Vista", "Solitaire", "World", "Crest", "Crown", "Palms", "Orchid"]

def generate_property_data(num_records=10000):
    data = []
    
    for i in range(num_records):
        # 1. Selection of City and Locality
        city = random.choice(CITIES)
        localities_list = list(LOCALITIES[city].keys())
        locality = random.choice(localities_list)
        locality_mult = LOCALITIES[city][locality]
        
        # 2. Selection of Property Type
        prop_types = list(PROPERTY_TYPES.keys())
        prop_probs = [PROPERTY_TYPES[pt]["prob"] for pt in prop_types]
        prop_type = np.random.choice(prop_types, p=prop_probs)
        type_mult = PROPERTY_TYPES[prop_type]["multiplier"]
        
        # 3. BHK and Area Logic
        if prop_type == "Apartment":
            bhk = int(np.random.choice([1, 2, 3, 4], p=[0.25, 0.45, 0.22, 0.08]))
            if bhk == 1:
                area = random.randint(500, 800)
            elif bhk == 2:
                area = random.randint(800, 1300)
            elif bhk == 3:
                area = random.randint(1300, 2000)
            else:
                area = random.randint(2000, 3500)
        elif prop_type == "Villa":
            bhk = int(np.random.choice([3, 4, 5], p=[0.3, 0.5, 0.2]))
            if bhk == 3:
                area = random.randint(1800, 3000)
            elif bhk == 4:
                area = random.randint(2800, 4500)
            else:
                area = random.randint(4000, 6500)
        elif prop_type == "Independent House":
            bhk = int(np.random.choice([2, 3, 4], p=[0.4, 0.4, 0.2]))
            if bhk == 2:
                area = random.randint(900, 1500)
            elif bhk == 3:
                area = random.randint(1400, 2400)
            else:
                area = random.randint(2200, 3800)
        else: # Penthouse
            bhk = int(np.random.choice([3, 4, 5], p=[0.4, 0.4, 0.2]))
            if bhk == 3:
                area = random.randint(2200, 3500)
            elif bhk == 4:
                area = random.randint(3200, 5000)
            else:
                area = random.randint(4500, 7500)
                
        # 4. Bathrooms Logic (Bathroom count usually correlates with BHK)
        if bhk == 1:
            bathrooms = int(np.random.choice([1, 2], p=[0.85, 0.15]))
        elif bhk == 2:
            bathrooms = int(np.random.choice([2, 3], p=[0.9, 0.1]))
        elif bhk == 3:
            bathrooms = int(np.random.choice([2, 3, 4], p=[0.1, 0.8, 0.1]))
        elif bhk == 4:
            bathrooms = int(np.random.choice([3, 4, 5], p=[0.15, 0.75, 0.1]))
        else: # 5 BHK
            bathrooms = int(np.random.choice([4, 5, 6], p=[0.1, 0.8, 0.1]))
            
        # 5. Furnishing
        furnishing = random.choice(list(FURNISHING_TYPES.keys()))
        furnishing_mult = FURNISHING_TYPES[furnishing]
        
        # 6. Property Age (in years)
        age = random.randint(0, 20)
        # Age depreciation factor (reduces price slightly, up to 30%)
        age_depreciation = max(0.70, 1.0 - (age * 0.015))
        
        # 7. Base price logic & noise
        base_rate = CITY_BASE_PRICES[city]
        
        # Calculate price per sqft
        price_per_sqft = base_rate * locality_mult * type_mult * furnishing_mult * age_depreciation
        
        # Apply random market noise (+/- 8%)
        noise = random.uniform(0.92, 1.08)
        price_per_sqft = price_per_sqft * noise
        
        # Final Price in Lakhs (1 Lakh = 100,000 INR)
        total_price_inr = price_per_sqft * area
        price_lakhs = round(total_price_inr / 100000.0, 2)
        
        # 8. Generate realistic property name/title
        builder = random.choice(BUILDERS)
        suffix = random.choice(PROJECT_SUFFIXES)
        project_name = f"{builder} {suffix}"
        
        # For houses/villas, sometimes call it "Independent Villa/House in Locality"
        if prop_type in ["Villa", "Independent House"] and random.random() > 0.5:
            property_title = f"{bhk} BHK Premium {prop_type}"
        else:
            property_title = f"{bhk} BHK Luxury {prop_type} at {project_name}"
            
        data.append({
            "Property_ID": f"PROP-{100000 + i}",
            "Title": property_title,
            "City": city,
            "Locality": locality,
            "Area_SqFt": area,
            "BHK": bhk,
            "Bathrooms": bathrooms,
            "Furnishing": furnishing,
            "Property_Age": age,
            "Property_Type": prop_type,
            "Price_Lakhs": price_lakhs
        })
        
    df = pd.DataFrame(data)
    df.to_csv("properties.csv", index=False)
    print(f"Successfully generated {num_records} property listings and saved to properties.csv")

if __name__ == "__main__":
    generate_property_data()

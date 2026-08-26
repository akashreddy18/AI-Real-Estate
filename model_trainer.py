import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
import joblib
import time

def train_model():
    print("Loading data from properties.csv...")
    try:
        df = pd.read_csv("properties.csv")
    except FileNotFoundError:
        print("Error: properties.csv not found. Please run data_generator.py first.")
        return

    print(f"Dataset shape: {df.shape}")

    # Define features and target
    X = df.drop(columns=["Property_ID", "Title", "Price_Lakhs"])
    y = df["Price_Lakhs"]

    # Define categorical and numerical features
    categorical_cols = ["City", "Locality", "Furnishing", "Property_Type"]
    numerical_cols = ["Area_SqFt", "BHK", "Bathrooms", "Property_Age"]

    print("Setting up preprocessing pipeline...")
    # Preprocessing for numerical data: standard scaling
    numerical_transformer = StandardScaler()

    # Preprocessing for categorical data: one-hot encoding
    categorical_transformer = OneHotEncoder(handle_unknown="ignore")

    # Bundle preprocessing for numerical and categorical data
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numerical_transformer, numerical_cols),
            ("cat", categorical_transformer, categorical_cols)
        ]
    )

    # Define the model (Random Forest Regressor)
    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=15,
        min_samples_split=5,
        random_state=42,
        n_jobs=-1
    )

    # Create the training pipeline
    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("model", model)
        ]
    )

    # Split data into training and validation sets
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    print(f"Training features shape: {X_train.shape}")
    print(f"Testing features shape: {X_test.shape}")

    # Train the model
    print("Training Random Forest Regressor model (this may take a few seconds)...")
    start_time = time.time()
    pipeline.fit(X_train, y_train)
    elapsed_time = time.time() - start_time
    print(f"Training completed in {elapsed_time:.2f} seconds.")

    # Evaluate the model
    y_pred = pipeline.predict(X_test)
    
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    
    print("\n--- Model Evaluation Metrics ---")
    print(f"R-squared (R2) Score: {r2:.4f} (indicates {r2*100:.2f}% of variance explained)")
    print(f"Mean Absolute Error (MAE): {mae:.2f} Lakhs (average prediction error)")
    print(f"Root Mean Squared Error (RMSE): {rmse:.2f} Lakhs")
    
    # Calculate percentage error relative to average price
    avg_price = y_test.mean()
    mape = (np.abs(y_test - y_pred) / y_test).mean() * 100
    print(f"Mean Absolute Percentage Error (MAPE): {mape:.2f}%")
    print(f"Average Property Price in Test Set: {avg_price:.2f} Lakhs")
    print("--------------------------------\n")

    # Save the model pipeline
    model_filename = "real_estate_model.joblib"
    print(f"Saving trained model pipeline to '{model_filename}'...")
    joblib.dump(pipeline, model_filename)
    print("Model saved successfully!")

if __name__ == "__main__":
    train_model()

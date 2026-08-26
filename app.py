from flask import Flask
from routes import main_bp
from data_processor import load_data
from prediction_engine import load_model

app = Flask(__name__)

# Load and store resources in app configuration
print("Initializing AuraHome AI resources...")
app.config['properties_df'] = load_data()
app.config['model'] = load_model()

# Register routes blueprint
app.register_blueprint(main_bp)

if __name__ == "__main__":
    app.run(debug=True, port=5000)

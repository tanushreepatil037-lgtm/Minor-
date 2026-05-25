import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import random
import re

app = Flask(__name__)
CORS(app)

# Load product data — use relative path so it works on any machine
print("📦 Loading products from CSV...")
_CSV_CANDIDATES = [
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "styles.csv-20260323T105359Z-3-001", "styles.csv", "styles.csv"),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "styles.csv"),
]
try:
    _csv_path = next((p for p in _CSV_CANDIDATES if os.path.exists(p)), None)
    if _csv_path is None:
        raise FileNotFoundError("styles.csv not found. Place it in the project folder.")
    df = pd.read_csv(_csv_path, on_bad_lines='skip')
    print(f"✅ Loaded {len(df)} products from {_csv_path}")
except Exception as e:
    print(f"⚠️ Error loading CSV: {e}")
    df = pd.DataFrame()

# Smart product search function
def find_products(user_message):
    user_message = user_message.lower()
    results = []
    
    # Extract gender
    gender = None
    if 'women' in user_message or 'woman' in user_message or 'female' in user_message:
        gender = 'Women'
    elif 'men' in user_message or 'man' in user_message or 'male' in user_message:
        gender = 'Men'
    
    # Extract usage/occasion
    usage = None
    usages = {
        'casual': 'Casual',
        'formal': 'Formal',
        'party': 'Party',
        'sport': 'Sports',
        'travel': 'Travel',
        'work': 'Work'
    }
    for key, val in usages.items():
        if key in user_message:
            usage = val
            break
    
    # Extract season
    season = None
    seasons = {
        'summer': 'Summer',
        'winter': 'Winter',
        'fall': 'Fall',
        'spring': 'Spring'
    }
    for key, val in seasons.items():
        if key in user_message:
            season = val
            break
    
    # Extract article type
    article_type = None
    article_keywords = {
        'shirt': 'Shirts',
        'tshirt': 'Tshirts',
        'jeans': 'Jeans',
        'trouser': 'Trousers',
        'jacket': 'Jackets',
        'dress': 'Dresses',
        'shoe': 'Shoes',
        'sneaker': 'Sneakers',
        'watch': 'Watches',
        'bag': 'Bags',
        'kurta': 'Kurta',
        'saree': 'Saree'
    }
    for key, val in article_keywords.items():
        if key in user_message:
            article_type = val
            break
    
    # Search products
    for _, product in df.iterrows():
        product_gender = str(product.get('gender', ''))
        product_usage = str(product.get('usage', ''))
        product_season = str(product.get('season', ''))
        product_article = str(product.get('articleType', ''))
        
        if gender and gender != product_gender:
            continue
        if usage and usage != product_usage:
            continue
        if season and season != product_season:
            continue
        if article_type and article_type != product_article:
            continue
        
        results.append(product)
        if len(results) >= 5:
            break
    
    return results

def format_product(product):
    return {
        'id': int(product.get('id', 0)),
        'name': product.get('productDisplayName', 'Product'),
        'gender': product.get('gender', ''),
        'category': product.get('masterCategory', ''),
        'subcategory': product.get('subCategory', ''),
        'articleType': product.get('articleType', ''),
        'color': product.get('baseColour', ''),
        'season': product.get('season', ''),
        'usage': product.get('usage', ''),
        'year': int(product.get('year', 0)) if product.get('year') else 0,
        'image': f"enhanced-images/{product.get('id', 0)}.jpg"
    }

def is_question(message):
    """Detect if user is asking a question rather than requesting products"""
    message_lower = message.lower()
    
    # Question words
    question_words = ['what', 'which', 'how', 'why', 'where', 'when', 'who', 'can you', 'do you', 'is there', 'are there']
    
    # Question patterns
    patterns = [
        r'what .* (color|colour|season|usage|category|type)',
        r'which .* (color|colour|season|usage)',
        r'how many',
        r'do you have',
        r'what (is|are)',
        r'what (do|does)',
        r'can you (show|list|tell) me (colors|colours|seasons|categories)',
        r'list (colors|colours|seasons)',
        r'(show|tell) me (what|which)'
    ]
    
    for pattern in patterns:
        if re.search(pattern, message_lower):
            return True
    
    return any(message_lower.startswith(q) for q in question_words)

def answer_question(message):
    """Answer questions about available data"""
    message_lower = message.lower()
    
    # Color question
    if 'color' in message_lower or 'colour' in message_lower:
        colors = df['baseColour'].dropna().unique().tolist()
        # Sort and take top 15
        colors = [c for c in colors if c and c != 'nan']
        colors = sorted(set(colors))[:15]
        
        return f"🎨 Available colors in our collection:\n\n{', '.join(colors)}\n\n💡 Want to see products in a specific color? Try: 'Show me blue shirts' or 'Find white dresses'"
    
    # Season question
    elif 'season' in message_lower:
        seasons = df['season'].dropna().unique().tolist()
        seasons = [s for s in seasons if s and s != 'nan']
        
        return f"🌤️ Seasons available:\n\n{', '.join(seasons)}\n\n💡 Try: 'Summer dresses for women' or 'Winter jackets for men'"
    
    # Category question
    elif 'category' in message_lower or 'type' in message_lower:
        categories = df['masterCategory'].dropna().unique().tolist()
        subcategories = df['subCategory'].dropna().unique().tolist()[:10]
        
        return f"📋 Main categories: {', '.join(categories)}\n\n👕 Popular sub-categories: {', '.join(subcategories)}\n\n💡 Try: 'Show me Apparel' or 'Find Footwear'"
    
    # Article type question
    elif 'article' in message_lower or 'product' in message_lower or 'item' in message_lower:
        articles = df['articleType'].dropna().unique().tolist()[:15]
        articles = [a for a in articles if a and a != 'nan']
        
        return f"👕 Product types we carry:\n\n{', '.join(articles)}\n\n💡 Try: 'Show me shirts' or 'Find jeans for men'"
    
    # Gender question
    elif 'gender' in message_lower or 'men' in message_lower or 'women' in message_lower:
        genders = df['gender'].dropna().unique().tolist()
        
        return f"👥 Available for: {', '.join(genders)}\n\n💡 Try: 'Men formal shirts' or 'Women summer dresses'"
    
    # Usage question
    elif 'usage' in message_lower or 'occasion' in message_lower:
        usages = df['usage'].dropna().unique().tolist()
        usages = [u for u in usages if u and u != 'nan']
        
        return f"🎉 Occasions/Usage:\n\n{', '.join(usages)}\n\n💡 Try: 'Casual shirts' or 'Formal shoes'"
    
    # General info question
    else:
        return f"📚 I can help you with:\n\n• Colors available\n• Seasons\n• Categories & sub-categories\n• Product types\n• Genders (Men/Women)\n• Usage (Casual/Formal etc.)\n\nJust ask: 'What colors?', 'Which seasons?', or 'What categories?'"

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    message = data.get('message', '')
    message_lower = message.lower()
    
    # 1. FIRST: Check if it's a question (WHAT COLORS, etc.)
    if is_question(message):
        response = answer_question(message)
        return jsonify({'response': response, 'products': []})
    
    # 2. Check if user wants product recommendations
    recommendation_keywords = ['show', 'find', 'look', 'recommend', 'suggest', 'want', 'need', 'get me', 'looking for']
    is_recommendation = any(keyword in message_lower for keyword in recommendation_keywords)
    
    # Also check for product-related words
    product_words = ['shirt', 'dress', 'jeans', 'shoe', 'jacket', 'watch', 'bag', 'kurta', 'saree', 'trouser']
    is_product_request = any(word in message_lower for word in product_words)
    
    if is_recommendation or is_product_request:
        products = find_products(message)
        
        if products:
            # Build response
            response = f"🎯 Here's what I found for '{message}':\n\n"
            for i, product in enumerate(products[:3], 1):
                name = product.get('productDisplayName', 'Product')
                article = product.get('articleType', 'item')
                color = product.get('baseColour', '')
                usage = product.get('usage', '')
                response += f"{i}. **{name}**\n"
                response += f"   👕 {article} | 🎨 {color} | 👔 {usage}\n\n"
            
            response += f"✨ Found {len(products)} matching items! Want me to help with something else?"
            
            formatted_products = [format_product(p) for p in products[:5]]
            return jsonify({'response': response, 'products': formatted_products})
        else:
            response = f"🤔 I couldn't find products matching '{message}'\n\n"
            response += "Try being more specific like:\n"
            response += "• 'Show me casual shirts for men'\n"
            response += "• 'Find women summer dresses'\n"
            response += "• 'Men formal shoes'\n\n"
            response += "Or ask me: 'What colors do you have?' to see available options."
            return jsonify({'response': response})
    
    # 3. Handle greetings
    if any(word in message_lower for word in ['hello', 'hi', 'hey', 'greetings', 'help']):
        return jsonify({'response': "👋 Hello! I'm your fashion assistant. I can help you with:\n\n• Finding products (try: 'Show me casual shirts for men')\n• Answering questions (try: 'What colors do you have?')\n• Suggesting items (try: 'Recommend formal shoes')\n\nWhat would you like?"})
    
    # 4. Default - help the user
    return jsonify({'response': "💡 I can help you find products or answer questions!\n\n🔍 Try:\n• 'Show me casual shirts for men'\n• 'Find women summer dresses'\n• 'What colors do you have?'\n• 'Which seasons are available?'"})

@app.route('/api/products', methods=['GET'])
def get_products():
    """Return products with optional filtering"""
    gender = request.args.get('gender', '')
    category = request.args.get('category', '')
    article = request.args.get('article', '')
    limit = int(request.args.get('limit', 100))
    
    filtered_df = df.copy()
    
    if gender:
        filtered_df = filtered_df[filtered_df['gender'].str.contains(gender, case=False, na=False)]
    if category:
        filtered_df = filtered_df[filtered_df['masterCategory'].str.contains(category, case=False, na=False)]
    if article:
        filtered_df = filtered_df[filtered_df['articleType'].str.contains(article, case=False, na=False)]
    
    products = filtered_df.head(limit).to_dict('records')
    formatted_products = [format_product(p) for p in products]
    
    return jsonify({
        'products': formatted_products,
        'count': len(formatted_products)
    })

@app.route('/api/colors', methods=['GET'])
def get_colors():
    """Get all available colors"""
    colors = df['baseColour'].dropna().unique().tolist()
    colors = [c for c in colors if c and c != 'nan']
    return jsonify({'colors': sorted(set(colors))})

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🎯 SMART FASHION CHATBOT - UPDATED!")
    print("="*60)
    print(f"📦 Loaded {len(df)} products")
    print("🌐 http://localhost:5000")
    print("\n💡 TRY THESE:")
    print("   • 'What colors do you have?' → Shows all colors")
    print("   • 'Which seasons are available?' → Shows seasons")
    print("   • 'Show me casual shirts for men' → Finds products")
    print("   • 'What categories do you have?' → Shows categories")
    print("="*60 + "\n")
    app.run(debug=os.environ.get('FLASK_DEBUG', 'false').lower() == 'true', port=5000)
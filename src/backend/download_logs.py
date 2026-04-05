import os
import json
import csv
from datetime import datetime
from google.cloud import firestore
from google.oauth2 import service_account

KEY_PATH = "serviceAccountKey.json"
OUTPUT_DIR = "firestore_logs"

def init_firestore():
    """Initialize Firestore client"""
    try:
        if not os.path.exists(KEY_PATH):
            print(f"❌ Error: {KEY_PATH} not found!")
            print(f"   Make sure serviceAccountKey.json is in the same folder")
            return None
        
        creds = service_account.Credentials.from_service_account_file(KEY_PATH)
        db = firestore.Client(credentials=creds, project=creds.project_id)
        print(f"✅ Connected to Firestore project: {creds.project_id}")
        return db
    except Exception as e:
        print(f"❌ Failed to initialize Firestore: {e}")
        return None

def download_collection_to_json(db, collection_name, output_file):
    """Download entire collection to JSON"""
    print(f"\n📥 Downloading {collection_name}...")
    
    try:
        docs = db.collection(collection_name).stream()
        
        data = []
        count = 0
        for doc in docs:
            doc_data = doc.to_dict()
            doc_data['id'] = doc.id
            
            for key, value in doc_data.items():
                if hasattr(value, 'timestamp'):
                    doc_data[key] = value.isoformat()
                elif hasattr(value, 'isoformat'):
                    doc_data[key] = value.isoformat()
            
            data.append(doc_data)
            count += 1
            
            if count % 100 == 0:
                print(f"   📦 Downloaded {count} documents...")
        
        if count == 0:
            print(f"   ⚠️ No documents found in {collection_name}")
            return 0
        
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        
        output_path = os.path.join(OUTPUT_DIR, output_file)
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        print(f"   ✅ Saved {count} documents to {output_path}")
        return count
    
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return 0

def download_collection_to_csv(db, collection_name, output_file):
    """Download collection to CSV"""
    print(f"\n📥 Downloading {collection_name} to CSV...")
    
    try:
        docs = db.collection(collection_name).stream()
        
        data = []
        for doc in docs:
            doc_data = doc.to_dict()
            doc_data['id'] = doc.id
            
            for key, value in doc_data.items():
                if hasattr(value, 'timestamp'):
                    doc_data[key] = value.isoformat()
                elif hasattr(value, 'isoformat'):
                    doc_data[key] = value.isoformat()
                elif isinstance(value, dict):
                    doc_data[key] = json.dumps(value)
                elif isinstance(value, list):
                    doc_data[key] = json.dumps(value)
            
            data.append(doc_data)
        
        if not data:
            print(f"   ⚠️ No data found in {collection_name}")
            return 0
        
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        
        output_path = os.path.join(OUTPUT_DIR, output_file)
        keys = data[0].keys()
        with open(output_path, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=keys)
            writer.writeheader()
            writer.writerows(data)
        
        print(f"   ✅ Saved {len(data)} documents to {output_path}")
        return len(data)
    
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return 0

def download_override_logs_filtered(db, limit=1000):
    """Download override logs with limit"""
    print(f"\n📥 Downloading override logs (limit: {limit})...")
    
    try:
        query = (
            db.collection('model_overrides')
            .order_by('timestamp', direction=firestore.Query.DESCENDING)
            .limit(limit)
        )
        
        docs = query.stream()
        
        data = []
        for doc in docs:
            doc_data = doc.to_dict()
            doc_data['id'] = doc.id
            
            if 'timestamp' in doc_data:
                if hasattr(doc_data['timestamp'], 'isoformat'):
                    doc_data['timestamp'] = doc_data['timestamp'].isoformat()
            
            data.append(doc_data)
        
        if not data:
            print(f"   ⚠️ No override logs found")
            return None
        
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        filename = f"override_logs_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        output_path = os.path.join(OUTPUT_DIR, filename)
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        print(f"   ✅ Saved {len(data)} override logs to {output_path}")
        return output_path
    
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return None

def download_all_logs(db):
    """Download all logging collections"""
    collections = {
        'model_overrides': 'Override logs (when rules override ML model)',
        'analysis_logs': 'Sentiment analysis logs',
        'system_activity_logs': 'System activity logs',
        'test_predictions': 'Test prediction logs',
        'keyword_extraction_logs': 'Keyword extraction logs',
        'system_stats': 'System statistics'
    }
    
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    
    print("\n" + "="*60)
    print(f"🚀 BULK DOWNLOAD STARTED: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*60)
    
    total = 0
    success = 0
    
    for collection_name, description in collections.items():
        print(f"\n📁 Collection: {collection_name}")
        print(f"   Description: {description}")
        
        try:
            output_file = f"{collection_name}_{timestamp}.json"
            count = download_collection_to_json(db, collection_name, output_file)
            
            if count > 0:
                total += count
                success += 1
        
        except Exception as e:
            print(f"   ❌ Failed: {e}")
    
    print("\n" + "="*60)
    print(f"✅ DOWNLOAD COMPLETE")
    print(f"   Collections processed: {success}/{len(collections)}")
    print(f"   Total documents: {total}")
    print(f"   Output folder: {OUTPUT_DIR}/")
    print("="*60)

def list_collections(db):
    """List all available collections"""
    print("\n📚 Available Collections:")
    print("-" * 40)
    
    try:
        collections = db.collections()
        
        count = 0
        for collection in collections:
            doc_count = len(list(db.collection(collection.id).limit(1).stream()))
            if doc_count > 0:
                print(f"   • {collection.id}")
                count += 1
        
        if count == 0:
            print("   ⚠️ No collections found")
        else:
            print(f"\n   Total: {count} collections")
    
    except Exception as e:
        print(f"   ❌ Error: {e}")

def get_collection_stats(db, collection_name):
    """Get statistics for a collection"""
    print(f"\n📊 Statistics for: {collection_name}")
    print("-" * 40)
    
    try:
        docs = list(db.collection(collection_name).stream())
        
        if not docs:
            print("   ⚠️ Collection is empty")
            return
        
        print(f"   Total documents: {len(docs)}")
        
        try:
            first_doc = docs[0].to_dict()
            last_doc = docs[-1].to_dict()
            
            if 'timestamp' in first_doc:
                print(f"   First entry: {first_doc['timestamp']}")
            if 'timestamp' in last_doc:
                print(f"   Last entry: {last_doc['timestamp']}")
        except:
            pass
        
        sample = docs[0].to_dict()
        print(f"\n   Sample fields:")
        for key in list(sample.keys())[:5]:
            print(f"      • {key}")
    
    except Exception as e:
        print(f"   ❌ Error: {e}")

def show_menu():
    """Display main menu"""
    print("\n" + "="*60)
    print("🔥 FIRESTORE LOG DOWNLOADER")
    print("="*60)
    print("\nOptions:")
    print("  1. Download all logs (JSON)")
    print("  2. Download override logs only (JSON)")
    print("  3. Download specific collection (JSON)")
    print("  4. Download specific collection (CSV)")
    print("  5. List all collections")
    print("  6. Show collection statistics")
    print("  0. Exit")
    print("-"*60)

def main():
    """Main execution"""
    db = init_firestore()
    
    if not db:
        print("\n❌ Cannot proceed without Firestore connection")
        return
    
    while True:
        show_menu()
        choice = input("\nChoose option (0-6): ").strip()
        
        if choice == "0":
            print("\n👋 Goodbye!")
            break
        
        elif choice == "1":
            download_all_logs(db)
        
        elif choice == "2":
            limit_input = input("Enter limit (default 1000): ").strip()
            limit = int(limit_input) if limit_input else 1000
            download_override_logs_filtered(db, limit=limit)
        
        elif choice == "3":
            list_collections(db)
            collection_name = input("\nEnter collection name: ").strip()
            if collection_name:
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{collection_name}_{timestamp}.json"
                download_collection_to_json(db, collection_name, filename)
        
        elif choice == "4":
            list_collections(db)
            collection_name = input("\nEnter collection name: ").strip()
            if collection_name:
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{collection_name}_{timestamp}.csv"
                download_collection_to_csv(db, collection_name, filename)
        
        elif choice == "5":
            list_collections(db)
        
        elif choice == "6":
            list_collections(db)
            collection_name = input("\nEnter collection name: ").strip()
            if collection_name:
                get_collection_stats(db, collection_name)
        
        else:
            print("❌ Invalid option!")
        
        input("\nPress Enter to continue...")

if __name__ == "__main__":
    print("\n" + "="*60)
    print("FIRESTORE LOG DOWNLOADER")
    print("Make sure serviceAccountKey.json is in the same folder!")
    print("="*60)
    
    main()
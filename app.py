import os
import requests
import feedparser
from flask import Flask, jsonify, render_template
from bs4 import BeautifulSoup

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_entry_content(entry_html, entry_date, entry_link, entry_id):
    soup = BeautifulSoup(entry_html, 'html.parser')
    updates = []
    
    h3_tags = soup.find_all('h3')
    if not h3_tags:
        desc_text = soup.get_text(separator=' ').strip()
        # Clean double spaces or excessive newlines
        desc_text = " ".join(desc_text.split())
        return [{
            'id': entry_id,
            'date': entry_date,
            'type': 'Update',
            'description_html': entry_html,
            'description_text': desc_text,
            'link': entry_link
        }]
        
    for index, h3 in enumerate(h3_tags):
        update_type = h3.get_text().strip()
        
        # Gather all siblings until the next h3 tag
        content_parts = []
        sibling = h3.next_sibling
        while sibling and sibling.name != 'h3':
            content_parts.append(str(sibling))
            sibling = sibling.next_sibling
            
        desc_html = "".join(content_parts).strip()
        desc_soup = BeautifulSoup(desc_html, 'html.parser')
        
        # Extract plain text for search and sharing
        desc_text = desc_soup.get_text(separator=' ').strip()
        desc_text = " ".join(desc_text.split())
        
        updates.append({
            'id': f"{entry_id}_{index}",
            'date': entry_date,
            'type': update_type,
            'description_html': desc_html,
            'description_text': desc_text,
            'link': entry_link
        })
        
    return updates

def fetch_and_parse_feed():
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        feed = feedparser.parse(response.content)
        
        all_updates = []
        for entry in feed.entries:
            date_str = entry.get('title', '') # Title of the entry is the date (e.g. "June 15, 2026")
            if not date_str:
                date_str = entry.get('updated', entry.get('published', ''))
            
            content_list = entry.get('content', [])
            if content_list:
                content = content_list[0].get('value', '')
            else:
                content = entry.get('summary', '')
                
            entry_id = entry.get('id', '')
            entry_link = entry.get('link', '')
            
            entry_updates = parse_entry_content(content, date_str, entry_link, entry_id)
            all_updates.extend(entry_updates)
            
        return all_updates, None
    except Exception as e:
        return [], str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    updates, error = fetch_and_parse_feed()
    if error:
        return jsonify({'success': False, 'error': error}), 500
    return jsonify({'success': True, 'notes': updates})

if __name__ == '__main__':
    # port 5001 avoids conflicting with AirPlay Receiver (macOS port 5000 issue)
    app.run(debug=True, host='0.0.0.0', port=5001)

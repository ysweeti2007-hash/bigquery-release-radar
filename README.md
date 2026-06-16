# BigQuery Release Radar

BigQuery Release Radar is a modern, responsive web application built with Python Flask and vanilla HTML, CSS, and JavaScript. It fetches the official Google BigQuery release notes feed, parses individual updates, and provides a sleek dashboard to browse, filter, search, and tweet about specific updates.

## 🛠️ Tech Stack & Dependencies

*   **Backend**: Python 3, Flask, `requests`, `feedparser`, `beautifulsoup4` (`bs4`)
*   **Frontend**: Plain HTML5, CSS3 (Custom Variables, Flexbox/Grid, Animations), Javascript (ES6+, Fetch API)
*   **Fonts & Icons**: *Inter* & *Outfit* (Google Fonts), *FontAwesome* (Icons)

## 📁 Project Structure

*   `app.py`: Flask application server. Fetches XML feed, parses HTML entries using BS4, and returns structured API responses.
*   `templates/index.html`: Responsive HTML5 structure with type filters, stats counters, feed list, and custom Twitter composer modal.
*   `static/css/style.css`: Clean, dark theme stylesheets with interactive transitions and color coding.
*   `static/js/app.js`: Frontend application logic including search, filtering, counts, toast notifications, and interactive character length counters.

## 🚀 How to Run

1. Make sure Python 3 is installed.
2. Install dependencies:
   ```bash
   pip install flask feedparser requests beautifulsoup4
   ```
3. Run the Flask application:
   ```bash
   python3 app.py
   ```
4. Access the web interface in your browser:
   **`http://127.0.0.1:5001/`**

## ✨ Core Features

*   **Micro-Update Splitting**: Splits composite daily release notes into individual cards (Features, Issues, Changes, Deprecations, Resolved).
*   **X (Twitter) Intent Composer**: Select any release note to open a custom, styled composer. The composer auto-truncates text to fit under the 280-character limit, highlights character counters dynamically (with an animated ring indicator), and opens Twitter's web intent.
*   **Advanced Search & Type Filtering**: Instant search across titles, descriptions, and types. Toggle badges to filter the feed to specific update categories.
*   **Real-time Analytics**: Displays statistics and breakdown bars by update type.
*   **Feedback & Toasts**: Inline notifications (toasts) notify you of successful updates, copies, or network states.

import os
import glob
import time
import re

frontend_dir = os.path.join(os.path.dirname(__file__), '..', 'frontend')
html_files = glob.glob(os.path.join(frontend_dir, '*.html'))

timestamp = int(time.time())

for filepath in html_files:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Replace dashboard.js
    new_content = re.sub(r'js/dashboard\.js(\?v=\d+)?', f'js/dashboard.js?v={timestamp}', content)
    # Replace api.js
    new_content = re.sub(r'js/api\.js(\?v=\d+)?', f'js/api.js?v={timestamp}', new_content)
    # Replace style.css
    new_content = re.sub(r'css/style\.css(\?v=\d+)?', f'css/style.css?v={timestamp}', new_content)
    
    if new_content != content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated {os.path.basename(filepath)}")

print("Done updating cache busters.")

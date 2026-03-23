import os
import sys

# Add poppler to PATH if it exists in project
poppler_path = os.path.join(os.path.dirname(__file__), 'poppler', 'Library', 'bin')
if os.path.exists(poppler_path):
    os.environ['PATH'] = poppler_path + os.pathsep + os.environ['PATH']
    print(f"✅ Using project Poppler: {poppler_path}")

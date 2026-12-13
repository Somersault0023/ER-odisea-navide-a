import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
story_path = ROOT / "story.json"
output_path = ROOT / "story-data.js"

with story_path.open(encoding="utf-8") as story_file: story = json.load(story_file)

javascript_data = json.dumps(story, ensure_ascii=False, separators=(",", ":"))
output_path.write_text(f"window.ADVENTURE_STORY = {javascript_data};\n", encoding="utf-8")
print(f"Generado {output_path.name} desde {story_path.name}.")

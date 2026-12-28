"""Rank existing entries by Radio Browser status. Never publish remote URLs or credentials."""
import json, pathlib, urllib.request
def refresh():
    endpoint = 'https://de1.api.radio-browser.info/json/stations/search?hidebroken=true&order=votes&reverse=true&limit=10000'
    req = urllib.request.Request(endpoint, headers={'User-Agent':'DigitalRadio-Web/1.0'})
    with urllib.request.urlopen(req, timeout=90) as response:
        live = json.load(response)
    available = {a.get('url_resolved') for a in live if a.get('lastcheckok') == 1}
    if len(available) < 1000:
        raise ValueError('Directory incomplete')
    for file in pathlib.Path('stations').glob('*.json'):
        rows = json.loads(file.read_text())
        rows.sort(key=lambda row: not any(url in available for url in row[1]))
        file.write_text(json.dumps(rows, ensure_ascii=False, separators=(',',':')))
if __name__ == '__main__':
    refresh()

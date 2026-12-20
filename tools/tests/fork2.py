import json, time, urllib.request, sys
BASE="https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns"
CODE=sys.argv[1]
if len(sys.argv)>2 and sys.argv[2]=="delete":
    urllib.request.urlopen(urllib.request.Request(f"{BASE}/{CODE}.json",method="DELETE")).read()
    print("deleted",CODE); raise SystemExit
raw=json.load(urllib.request.urlopen(f"{BASE}/oldworld/oldworld-campaign-v3.json"))
c=json.loads(raw) if isinstance(raw,str) else raw
c.pop("hostAuth",None)
# A test copy starts from a settled campaign, whatever the live one
# happens to be doing. Live is a real campaign being played: the day
# the group started their draft, every suite that expects a round
# panel forked a half-drafted campaign and failed, and none of the
# failures had anything to do with the code under test. A suite that
# wants a draft seeds one itself (qa-draft does).
c["draft"]=None
c["title"]=f"TEST COPY - {CODE}"
c["updatedAt"]=int(time.time()*1000)
urllib.request.urlopen(urllib.request.Request(
    f"{BASE}/{CODE}/oldworld-campaign-v3.json",
    data=json.dumps(json.dumps(c)).encode(), method="PUT",
    headers={"Content-Type":"application/json"})).read()
print("forked live ->",CODE, len(c["territories"]),"territories")

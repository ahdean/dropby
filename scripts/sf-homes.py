"""
San Francisco homes for the village map (public/sf-homes/): every house,
condo and apartment building on the San Francisco Assessor-Recorder's 2025
secured roll (DataSF, "Assessor Historical Secured Property Tax Rolls",
dataset wv5m-vpq2): its address, kind, year built, floor area, bedrooms,
bathrooms, units, storeys, last sale (month), assessed value, and an
estimated price, in 500 m tiles of the map's coordinates (sf.ts).

The estimate: a home sold since 2024 is worth its assessed value (California
assesses a home at its price when it's sold); otherwise its floor area times
the median dollars a square foot of homes of its kind in its neighbourhood
sold since 2023 (and never less than its assessed value). The roll has no
owners' names, and neither does this.

  python3 scripts/sf-homes.py public/sf-homes
"""
import urllib.parse, urllib.request
import json, re, statistics, collections, os, sys
OUT=sys.argv[1]
FIELDS="parcel_number,property_location,use_definition,property_class_code_definition,year_property_built,property_area,number_of_bedrooms,number_of_bathrooms,number_of_units,number_of_stories,current_sales_date,assessed_land_value,assessed_improvement_value,assessor_neighborhood,the_geom"
rows=[]
for off in range(0, 400000, 50000):
    q=urllib.parse.urlencode({"$select":FIELDS,"$where":"closed_roll_year='2025' AND use_definition in ('Single Family Residential','Multi-Family Residential')","$order":"parcel_number","$limit":50000,"$offset":off})
    with urllib.request.urlopen("https://data.sf.gov/resource/wv5m-vpq2.json?"+q, timeout=600) as f:
        page=json.load(f)
    rows+=page
    if len(page)<50000: break
LON0=-122.52; LAT0=37.835; MLON=87970; MLAT=111000
TYPES={'ST':'St','AV':'Ave','DR':'Dr','BL':'Blvd','WY':'Way','CT':'Ct','PL':'Pl','TR':'Ter','LN':'Ln','RD':'Rd','HY':'Hwy','PZ':'Plaza','AL':'Alley','CR':'Cir','PK':'Park','WK':'Walk','SQ':'Sq','RW':'Row','HL':'Hill','LP':'Loop','PT':'Point','EX':'Expy','TN':'Tunnel'}
def word(w):
    if re.match(r'^\d+(ST|ND|RD|TH)$', w): return w.lower()
    if w.startswith("MC") and len(w)>2: return "Mc"+w[2:].capitalize()
    if "'" in w: return "'".join(p.capitalize() for p in w.split("'"))
    return w.capitalize()
def address(loc):
    if not loc or len(loc)<12: return None
    num=loc[5:9].strip().lstrip('0') or loc[0:4].strip().lstrip('0')
    name=loc[10:30].strip()
    rest=loc[30:]
    t=rest[:2].strip(); unit=rest[2:].strip()
    if t and not t.isalpha():
        unit=(t+unit).strip(); t=''
    if not name: return None
    street=' '.join(word(w) for w in name.split())
    a=(f"{num} " if num else "")+street+(" "+TYPES.get(t,t.capitalize()) if t else "")
    unit=unit.lstrip('0')
    if unit: a+=f" #{unit}"
    return a
def num(v):
    try: return float(v)
    except: return 0.0
KIND={'Condominium':'c','Live/Work Condominium':'c','Condominium BMR':'c','Condominium Economic Unit':'c','Coop Units Unsegregated':'c','Dwelling':'h','Dwellings - Apt 4 units or less':'h','Flats & Duplex':'f','Apartment 5 to 14 Units':'a','Apartment 4 units or less':'a','Apartment 15 Units or more':'a','Flat & Store 4 units or less':'f'}
recs=[]
for r in rows:
    g=r.get('the_geom')
    if not g: continue
    lon,lat=g['coordinates']
    a=address(r.get('property_location'))
    if not a: continue
    sale=(r.get('current_sales_date') or '')[:7]
    k=KIND.get(r.get('property_class_code_definition') or '', 'h' if r.get('use_definition')=='Single Family Residential' else 'a')
    recs.append(dict(p=r['parcel_number'], x=round((lon-LON0)*MLON,1), y=round((LAT0-lat)*MLAT,1), a=a, k=k,
        yr=int(num(r.get('year_property_built'))) or 0, sq=int(num(r.get('property_area'))), bd=int(num(r.get('number_of_bedrooms'))), ba=num(r.get('number_of_bathrooms')),
        u=int(num(r.get('number_of_units'))), st=int(num(r.get('number_of_stories'))), sale=sale, av=int(num(r.get('assessed_land_value'))+num(r.get('assessed_improvement_value'))), n=r.get('assessor_neighborhood') or ''))
print(len(recs), "records")
# $ a square foot from recent sales (2023 on): the assessed value is close to the price paid.
groups=collections.defaultdict(list); bykind=collections.defaultdict(list)
for r in recs:
    if r['sale']>='2023-01' and r['sq']>=300 and r['av']>=100000 and not (r['k']=='c' and r['av']<250000):
        ppsf=r['av']/r['sq']
        if 150<ppsf<4000:
            groups[(r['n'],r['k'])].append(ppsf); bykind[r['k']].append(ppsf)
med={k:statistics.median(v) for k,v in groups.items() if len(v)>=8}
medk={k:statistics.median(v) for k,v in bykind.items()}
print("kind medians", {k:round(v) for k,v in medk.items()})
def estimate(r):
    if r['sale']>='2024-01' and r['av']>0: return r['av']
    m=med.get((r['n'],r['k']), medk.get(r['k'], 900))
    if r['sq']>=200:
        e=r['sq']*m
    else:
        # No floor area on the roll: the assessed value grown 4% a year since the sale.
        yrs=max(0,2025-int(r['sale'][:4])) if r['sale'] else 30
        e=r['av']*min(8,1.04**yrs)
    e=max(e, r['av'])
    step=5000 if e>=1_000_000 else 1000
    return int(-(-e//step)*step)
for r in recs: r['e']=estimate(r)
es=sorted(r['e'] for r in recs)
print("estimate median", es[len(es)//2], "p10", es[len(es)//10], "p90", es[len(es)*9//10])
# Tiles of 500 m.
NB=sorted(set(r['n'] for r in recs))
nbi={n:i for i,n in enumerate(NB)}
os.makedirs(OUT, exist_ok=True)
tiles=collections.defaultdict(list)
for r in recs:
    tx=int(r['x']//500); ty=int(r['y']//500)
    tiles[(tx,ty)].append([r['p'], round(r['x']), round(r['y']), r['a'], r['k'], r['yr'], r['sq'], r['bd'], r['ba'] if r['ba']%1 else int(r['ba']), r['u'], r['st'], r['sale'], r['av'], r['e'], nbi[r['n']]])
for (tx,ty),lst in tiles.items():
    lst.sort(key=lambda v:(v[1],v[2]))
    json.dump(lst, open(f'{OUT}/{tx}_{ty}.json','w'), separators=(',',':'))
json.dump({"neighbourhoods":NB,"tile":500,"tiles":sorted(f"{tx}_{ty}" for tx,ty in tiles),"roll":2025,"count":len(recs)}, open(f'{OUT}/index.json','w'), separators=(',',':'))
total=sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))
print("tiles", len(tiles), "bytes", total, "max tile", max(len(v) for v in tiles.values()))

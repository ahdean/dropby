"""Which papers are from China, so they can be left out of the Health tab.

A paper is from China if either is true:
- its first author's first-listed workplace is there ("team"), or
- the people it studied all live there ("people").

China here means the mainland, Hong Kong and Macau. A paper whose people come from several countries, China among them, stays:
its published result can't be split. Papers on people of Chinese descent elsewhere stay too.
"""

import re

PLACES = (
    "Beijing|Peking|Shanghai|Guangzhou|Shenzhen|Wuhan|Hangzhou|Nanjing|Chengdu|Chongqing|Tianjin|Xi['’]an|Shenyang|Dalian|Jinan|Qingdao|Zhengzhou|Changsha|Harbin|"
    "Suzhou|Hefei|Kunming|Nanning|Fuzhou|Xiamen|Lanzhou|Taiyuan|Shijiazhuang|Changchun|Nanchang|Guiyang|Wenzhou|Ningbo|Nantong|Wuxi|Haikou|Shantou|Yangzhou|Zhejiang|"
    "Jiangsu|Guangdong|Sichuan|Hubei|Hunan|Henan|Hebei|Shandong|Shanxi|Shaanxi|Liaoning|Jilin|Heilongjiang|Anhui|Fujian|Jiangxi|Guangxi|Guizhou|Yunnan|Gansu|Qinghai|"
    "Ningxia|Xinjiang|Inner Mongolia|Tibet|Hainan|Tsinghua|Fudan|Nankai|Tongji|Sun Yat-sen"
)
CHINA = re.compile(rf"\bChina\b|Hong Kong|Maca[uo]\b|\b(?:{PLACES})\b")
TAIWAN = re.compile(r"Taiwan|Taipei|Taichung|Kaohsiung|Tainan|Taoyuan|Hsinchu|Changhua|Chiayi|Yunlin")
# Journals that print every author's workplace as one text: the first author's is up to the first country.
COUNTRY = re.compile(
    r"\b(USA|U\.S\.A\.?|United States|UK|United Kingdom|England|Scotland|Canada|Australia|New Zealand|Japan|Korea|Germany|France|Italy|Spain|Netherlands|Belgium|Sweden|Denmark|"
    r"Norway|Finland|Switzerland|Austria|Ireland|Portugal|Greece|Poland|Israel|Iran|India|Singapore|Malaysia|Thailand|Brazil|Mexico|Turkey|Boston|New York|Baltimore|Sydney|London|Oxford)\b"
)
COHORTS = re.compile(
    r"Kadoorie|Shanghai (Women|Men)|China Health and (Nutrition|Retirement)|Guangzhou Biobank|Dongfeng[- ]Tongji|China[- ]PAR|Linxian|China Multi-?Ethnic|Chinese Longitudinal Healthy Longevity"
)
# People of Chinese descent somewhere else, and words that aren't about people.
ELSEWHERE = re.compile(
    r"(Singapore(an)?|Malaysian|Hawaii\w*|Asian|Australian|Canadian|British) Chinese|Chinese[- ](American|Canadian|Australian|Singaporean|Malaysian)s?|Singapore Chinese Health Study|Chinese (cabbage|tea|green tea|black tea|herb\w*|medicine|food|traditional|clinical trial\w*)|traditional Chinese|Touchi",
    re.I,
)
PEOPLE = re.compile(rf"\bChina\b|\bChinese\b|Hong Kong|Maca[uo]\b|\b(?:{PLACES})\b")
GEO = {"China", "Hong Kong", "Macau"}
# "18 countries": people from many places, whichever the abstract names.
MANY = re.compile(r"\b(\d{1,3}|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|many|multiple|low-income|middle-income) (\w+[- ]){0,3}countries\b|\b(?-i:PURE|MESA)\b", re.I)
# Everyone in this one is in the Shanghai Men's Health Study, though its abstract names another country (read by hand).
READ = ("Associations of Dietary Intakes of Calcium, Magnesium, and Soy Isoflavones With Bone Fracture Risk in Men",)
# Headings for regions, which say nothing about another country.
REGIONS = {"Asia", "Asia, Eastern", "Far East", "Asia, Southeastern", "Asian People"}


def team(workplace):
    """Whether a workplace, as PubMed prints it, is in China."""
    if TAIWAN.search(workplace):
        first = TAIWAN.search(workplace).start()
        here = CHINA.search(workplace)
        # "China Medical University, Taichung, Taiwan", and "Taiwan, Republic of China"
        if not here or first < 400:
            return False
    here = CHINA.search(workplace)
    if not here:
        return False
    if len(workplace) > 400 or workplace.startswith("From "):
        other = COUNTRY.search(workplace)
        return not (other and other.start() < here.start())
    return True


def people(r, others, review=False):
    """Whether everyone studied lives in China. `others`: the other countries the paper names."""
    if r["t"].startswith(READ):
        return True
    title = ELSEWHERE.sub("", r["t"])
    if MANY.search(r["t"] + ". " + (r["a"] or "")) or re.search(r"Singapore|Malaysia|Taiwan", r.get("aff") or ""):
        return False
    if review:
        return bool(PEOPLE.search(title)) and not others(r["t"], "")
    geo = {g for g in r.get("geo", []) if g not in REGIONS}
    if geo & GEO or geo and all(re.search(PLACES, g) for g in geo):
        return geo <= GEO or all(g in GEO or re.search(PLACES, g) for g in geo)
    if geo:
        return False
    abstract = ELSEWHERE.sub("", r["a"] or "")
    if COHORTS.search(r["t"] + ". " + abstract) or PEOPLE.search(title):
        return not others(r["t"], r["a"] or "")
    return bool(PEOPLE.search(abstract)) and not others(r["t"], r["a"] or "")


def from_china(r, others, review=False):
    """ "team", "people" or None. `r`: a paper with its title `t`, abstract `a`, first author's first workplace `aff`,
    MeSH places `geo`, and the share of its authors who work in China, `share`."""
    aff = r.get("aff") or ""
    # (a few records cut the first author's workplace short, before its country: then where most of the authors work)
    if team(aff) or r.get("share", 0) >= 2 / 3 and not (COUNTRY.search(aff) or TAIWAN.search(aff)) and len(aff) < 60:
        return "team"
    return "people" if people(r, others, review) else None

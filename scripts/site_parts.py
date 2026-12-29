"""Markup shared by the page builders."""
def footer(rel):
    return '<footer class="footer"><span>Naturalis Lingua &copy; 2026 · <a href="https://www.tiktok.com/@naturalis_lingua">TikTok @naturalis_lingua</a></span></footer>'

def ensure_footer(html,rel):
    """Add the footer after </main> when a page has none. Idempotent."""
    if '<footer' in html or '</main>' not in html:return html
    return html.replace('</main>','</main>\n\n'+footer(rel)+'\n',1)

def summary(text,limit=160):
    """Leading sentences of a description that fit a meta description."""
    out=''
    for sentence in text.replace('? ','?|').replace('. ','.|').split('|'):
        if len(out)>=50 and len(out)+1+len(sentence)>limit:break
        out=(out+' '+sentence).strip()
    return out if len(out)<=limit else out[:limit-1].rsplit(' ',1)[0]+'…'

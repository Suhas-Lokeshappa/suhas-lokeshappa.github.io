"""Generate and validate the public resume from the website's limited data model."""
import json
import re
import sys
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from pypdf import PdfReader
import reportlab
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, KeepTogether, PageBreak

fonts = Path(reportlab.__file__).parent / 'fonts'
for name, filename in [('Regular','Vera.ttf'), ('Strong','VeraBd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(fonts / filename)))
pdfmetrics.registerFontFamily('Regular', normal='Regular', bold='Strong')
ink, rust, muted = '#19242c', '#a0390e', '#45545f'
links = [('LinkedIn','https://www.linkedin.com/in/suhaslokeshappa/'),
         ('GitHub','https://github.com/Suhas-Lokeshappa'),
         ('suhas-lokeshappa.github.io','https://suhas-lokeshappa.github.io/')]
name='Suhas Lokeshappa'

def para(text, size=10.4, bold=False, color=ink, gap=0, **kwargs):
    return Paragraph(text, ParagraphStyle('resume', fontName='Strong' if bold else 'Regular',
        fontSize=size, leading=size*1.42, spaceAfter=gap, textColor=colors.HexColor(color), **kwargs))

def section(title):
    return para(title, 13, True, rust, 7, spaceBefore=13, keepWithNext=True)

def entry(title, organization, dates):
    if dates and sum(pdfmetrics.stringWidth(s,f,9.6) for s,f in [(title,'Strong'),(organization,'Regular'),(dates,'Regular')]) < 465:
        return para(f'<b>{escape(title)}</b>  ·  {escape(organization)}  |  {escape(dates)}',10.3,gap=11)
    return KeepTogether([para(escape(title),10.6,True),
        para(escape('   |   '.join(filter(None,[organization,dates]))),10,False,muted,8)])

def render(data):
    buf=BytesIO()
    doc=SimpleDocTemplate(buf,pagesize=A4,leftMargin=33,rightMargin=33,topMargin=27,bottomMargin=37,
                          title=name+' | Embedded Systems Engineer',author=name,invariant=1)
    story=[para(name,23,True),para('Embedded Systems Engineer · Verification &amp; Validation',11.5,True,ink,4),
           para('   /   '.join(f'<link href="{url}">{label}</link>' for label,url in links),10,True,rust,11),
           para('I test real-time hypervisors and automotive controllers. My automotive work includes over 500 hardware-in-the-loop tests and automation of 80–90% of test execution across battery management, diagnostics and drivetrain programs.')]
    if data['roles']:
        story.append(section('Experience'))
        for role in data['roles']:
            story.append(entry(role['title'],role['employer'],role['dates']))
    story.extend([section('Selected engineering work'),
        para('<b>Real-time systems</b>  Automated hypervisor regression tests using Python, Bash and Jenkins to check partition isolation across operating systems.',10,gap=6),
        para('<b>Battery management</b>  Built hardware-in-the-loop benches and used CAN traces to investigate controller integration faults.',10,gap=5)])
    story.append(section('Certifications'))
    for cert in data['certifications']:
        story.append(entry(cert['name'],cert['issuer'],cert['issued']))
    story.extend([PageBreak(),para('Engineering profile',19,True),section('Technical skills')])
    for title,values in data['skills']:
        story.append(para('<b>'+escape(title)+'</b>  '+escape(values),10,gap=7))
    if data['projects']:
        story.append(section('Engineering projects'))
        for p in data['projects']:
            story.append(entry(p['title'],p['summary'] or p['source'],p['dates']))
    if data['education']:
        story.append(section('Education'))
        for edu in data['education']:
            story.append(entry(edu['degree'],edu['school'],edu['dates']))
    if data['languages']:
        story.append(section('Languages'))
        for lang in data['languages']:
            story.append(para('<b>'+escape(lang['name'])+'</b>  '+escape(lang['level']),10,gap=5))
    def footer(canvas,document):
        canvas.setStrokeColor(colors.HexColor('#cdd3d5'))
        canvas.line(39,31,A4[0]-39,31)
        canvas.setFillColor(colors.HexColor(muted))
        canvas.setFont('Regular',8)
        canvas.drawString(39,18,name)
        canvas.drawRightString(A4[0]-39,18,str(document.page))
    # Keep headings with the next entry, even for long, wrapped records.
    for i in reversed(range(len(story)-1)):
        if getattr(getattr(story[i],'style',None),'keepWithNext',False):
            story[i].style.keepWithNext=False
            following=story[i+1]
            elements=following._content if isinstance(following,KeepTogether) else [following]
            story[i:i+2]=[KeepTogether([story[i],*elements])]
    doc.build(story,onFirstPage=footer,onLaterPages=footer)
    return buf.getvalue()

def verify(pdf,data):
    reader=PdfReader(BytesIO(pdf))
    text=' '.join(page.extract_text() for page in reader.pages)
    compact=lambda s: ''.join(s.split())
    fields=data['roles']+data['certifications']+data['education']+data['languages']
    fields.extend({'title':p['title'],'summary':p['summary'],'dates':p['dates']} for p in data['projects'])
    fields.extend(dict(title=t,skills=v) for t,v in data['skills'])
    for item in fields:
        for value in item.values():
            if isinstance(value,str) and compact(value) not in compact(text):
                raise ValueError('Missing or unsupported profile text in PDF')
    if re.search(r'@|(?:\d[ ().+-]*){8}|credential ID|license number|salary|confidential',text,re.I):
        raise ValueError('Potential sensitive content in PDF')
    urls={a.get_object()['/A']['/URI'] for page in reader.pages for a in page.get('/Annots',[])}
    if urls!={url for _,url in links}:
        raise ValueError('Invalid resume links')
    print(f'Public resume verified ({len(reader.pages)} pages)')

if __name__=='__main__':
    data=json.load(sys.stdin)
    pdf=render(data)
    verify(pdf,data)
    Path('public/Suhas-Lokeshappa-Resume.pdf').write_bytes(pdf)

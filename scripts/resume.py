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
from reportlab.platypus import SimpleDocTemplate, Paragraph, KeepTogether

fonts = Path(reportlab.__file__).parent / 'fonts'
for name, filename in [('Regular','Vera.ttf'), ('Strong','VeraBd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(fonts / filename)))
pdfmetrics.registerFontFamily('Regular', normal='Regular', bold='Strong')
ink, rust, muted = '#19242c', '#a0390e', '#45545f'
links = [('LinkedIn','https://www.linkedin.com/in/suhaslokeshappa/'),
         ('GitHub','https://github.com/Suhas-Lokeshappa'),
         ('suhas-lokeshappa.github.io','https://suhas-lokeshappa.github.io/')]
name='Suhas Lokeshappa'

def para(text, size=9.4, bold=False, color=ink, gap=0, **kwargs):
    return Paragraph(text, ParagraphStyle('resume', fontName='Strong' if bold else 'Regular',
        fontSize=size, leading=size*1.29, spaceAfter=gap, textColor=colors.HexColor(color), **kwargs))

def section(title):
    return para(title, 12, True, rust, 5, spaceBefore=9, keepWithNext=True)

def entry(title, organization, dates):
    if dates and sum(pdfmetrics.stringWidth(s,f,9.6) for s,f in [(title,'Strong'),(organization,'Regular'),(dates,'Regular')]) < 465:
        return para(f'<b>{escape(title)}</b>  ·  {escape(organization)}  |  {escape(dates)}',9.6,gap=7)
    return KeepTogether([para(escape(title),9.6,True),
        para(escape('   |   '.join(filter(None,[organization,dates]))),9.1,False,muted,5)])

def render(data):
    buf=BytesIO()
    doc=SimpleDocTemplate(buf,pagesize=A4,leftMargin=33,rightMargin=33,topMargin=27,bottomMargin=37,
                          title=name+' | Embedded Systems Engineer',author=name,invariant=1)
    story=[para(name,23,True),para('Embedded Systems Engineer · Verification &amp; Validation',11.5,True,ink,4),
           para('   /   '.join(f'<link href="{url}">{label}</link>' for label,url in links),9.4,True,rust,8),
           para('I test real-time hypervisors and automotive controllers. My automotive work includes over 500 hardware-in-the-loop tests and automation of 80–90% of test execution across battery management, diagnostics and drivetrain programs.')]
    if data['roles']:
        story.append(section('Experience'))
        for role in data['roles']:
            story.append(entry(role['title'],role['employer'],role['dates']))
    story.append(section('Certifications'))
    for cert in data['certifications']:
        story.append(entry(cert['name'],cert['issuer'],cert['issued']))
    story.append(section('Technical skills'))
    for title,values in data['skills']:
        story.append(para('<b>'+escape(title)+'</b>  '+escape(values),9.2,gap=3))
    story.extend([section('Projects'),
        para('<b>Embedded V&amp;V Framework</b>  Python and pytest framework design for requirements-based testing.',9.2,gap=3),
        para('<b>Assistive smart glasses</b>  Design for face recognition and obstacle detection.',9.2),
        section('Education'),
        entry('M.Eng. Electrical Engineering & Embedded Systems','Ravensburg-Weingarten University of Applied Sciences','Sep 2025 – Present'),
        entry('B.Eng. Electronics & Instrumentation Engineering','JSS Science and Technology University','Aug 2017 – Aug 2021'),
        para('<b>Languages</b>  English C1 · German B1 · Kannada · Hindi · Japanese JLPT N5',9.2,spaceBefore=5)])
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
    for item in data['roles']+data['certifications']:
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

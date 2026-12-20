from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree

# ---------- Exact MediClock Deck Palette ----------
NAVY       = RGBColor(0x0B, 0x1F, 0x33)
STEEL      = RGBColor(0x12, 0x3A, 0x5A)
TEAL       = RGBColor(0x13, 0xA3, 0xA3)
TEAL_LIGHT = RGBColor(0xE6, 0xF7, 0xF7)
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
MUTED      = RGBColor(0x5A, 0x6F, 0x83)
CHROME     = RGBColor(0xD5, 0xE1, 0xEA)
INNER_BG   = RGBColor(0xF4, 0xF8, 0xFB)
BORDER     = RGBColor(0xCF, 0xDE, 0xEA)

MORNING    = RGBColor(0xE0, 0xA8, 0x2E)
MORNING_BG = RGBColor(0xFF, 0xF4, 0xD6)
AFTERNOON  = RGBColor(0x3F, 0x8F, 0xCB)
AFT_BG     = RGBColor(0xDF, 0xF1, 0xFC)
NIGHT      = RGBColor(0x5B, 0x63, 0xB7)
NIGHT_BG   = RGBColor(0xE6, 0xE8, 0xFA)
GREEN      = RGBColor(0x2E, 0x9E, 0x6B)
RED        = RGBColor(0xD6, 0x45, 0x45)
RED_BG     = RGBColor(0xFD, 0xEC, 0xEA)
RED_DARK   = RGBColor(0x9E, 0x1C, 0x1C)

CODE_CYAN  = RGBColor(0x7F, 0xE3, 0xE3)
CODE_WHITE = RGBColor(0xE8, 0xF1, 0xF8)
CODE_GRAY  = RGBColor(0x7F, 0x96, 0xAB)
CODE_GOLD  = RGBColor(0xF2, 0xC8, 0x6B)
CODE_RED   = RGBColor(0xFF, 0x8A, 0x8A)
CODE_GREEN = RGBColor(0x7C, 0xE0, 0xAE)

LIVE_URL = "https://mediclock-live.vercel.app"

FONT_DISPLAY = "Cambria"
FONT_BODY    = "Calibri"
FONT_MONO    = "Courier New"


def add_shadow(shape, blur="101600", dist="25400", alpha="14000"):
    spPr = shape._element.spPr
    effectLst = spPr.find(qn("a:effectLst"))
    if effectLst is not None:
        spPr.remove(effectLst)
    effectLst = etree.SubElement(spPr, qn("a:effectLst"))
    shdw = etree.SubElement(effectLst, qn("a:outerShdw"), attrib={
        "sx": "100000", "sy": "100000", "kx": "0", "ky": "0",
        "algn": "bl", "rotWithShape": "0",
        "blurRad": blur, "dist": dist, "dir": "5400000",
    })
    srgb = etree.SubElement(shdw, qn("a:srgbClr"), attrib={"val": "0B1F33"})
    etree.SubElement(srgb, qn("a:alpha"), attrib={"val": alpha})


def no_line(shape):
    shape.line.fill.background()


def add_line_color(shape, color, pt_width=1.0):
    shape.line.color.rgb = color
    shape.line.width = Pt(pt_width)


def set_round_radius(shape, adj_val=0.05):
    try:
        shape.adjustments[0] = adj_val
    except Exception:
        pass


def set_run(run, text, font=FONT_BODY, size=12, color=NAVY, bold=False, italic=False, hyperlink=None):
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run.font.italic = italic
    if hyperlink:
        run.hyperlink.address = hyperlink


def replace_shape_text(shape, text, font=None, size=None, color=None, bold=None):
    tf = shape.text_frame
    p0 = tf.paragraphs[0]
    if p0.runs:
        r0 = p0.runs[0]
        f = font or r0.font.name
        s = size if size is not None else (r0.font.size.pt if r0.font.size else None)
        b = bold if bold is not None else r0.font.bold
        c = color
        if c is None and r0.font.color and r0.font.color.type == 1:
            c = r0.font.color.rgb
        align = p0.alignment
    else:
        f, s, b, c, align = font, size, bold, color, p0.alignment
    tf.clear()
    p = tf.paragraphs[0]
    if align is not None:
        p.alignment = align
    r = p.add_run()
    r.text = text
    if f:
        r.font.name = f
    if s:
        r.font.size = Pt(s)
    if b is not None:
        r.font.bold = b
    if c is not None:
        r.font.color.rgb = c


def add_textbox(slide, x, y, w, h, text="", font=FONT_BODY, size=12, color=NAVY,
                bold=False, italic=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, hyperlink=None):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = align
    if text:
        set_run(p.add_run(), text, font=font, size=size, color=color, bold=bold, italic=italic, hyperlink=hyperlink)
    return tb


def add_rect(slide, x, y, w, h, fill_color, shape_type=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.06, border_color=None, border_pt=1.0, shadow=False):
    sh = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill_color
    if shape_type == MSO_SHAPE.ROUNDED_RECTANGLE:
        set_round_radius(sh, radius)
    if border_color is not None:
        add_line_color(sh, border_color, border_pt)
    else:
        no_line(sh)
    if shadow:
        add_shadow(sh)
    return sh


def add_badge(slide, x, y, w, h, text, bg_color, fg_color=WHITE, size=7.2):
    b = add_rect(slide, x, y, w, h, bg_color, radius=0.45)
    tf = b.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0)
    tf.margin_bottom = Inches(0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    set_run(p.add_run(), text, font=FONT_BODY, size=size, color=fg_color, bold=True)
    return b


def insert_slide_after(prs, index_zero_based, layout):
    """Add a slide using `layout` and move it to index_zero_based + 1."""
    new_slide = prs.slides.add_slide(layout)
    sldIdLst = prs.slides._sldIdLst
    new_id = sldIdLst[-1]
    sldIdLst.remove(new_id)
    sldIdLst.insert(index_zero_based + 1, new_id)
    return new_slide


def add_code_lines(tf, lines):
    """lines: list of list of (text, color, bold) tuples."""
    tf.clear()
    for idx, segments in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_before = Pt(0)
        p.space_after = Pt(1.5)
        for seg in segments:
            text, color = seg[0], seg[1]
            bold = seg[2] if len(seg) > 2 else False
            r = p.add_run()
            r.text = text
            r.font.name = FONT_MONO
            r.font.size = Pt(10.0)
            r.font.color.rgb = color
            r.font.bold = bold


def main():
    prs = Presentation("MediClock Presentation v3.pptx")

    # ==========================================================
    # SLIDE 1 — Title Slide: fix compile command + add live link
    # ==========================================================
    s1 = prs.slides[0]
    replace_shape_text(
        s1.shapes[13],
        "$ clang -x c mediclock.cpp -o mediclock",
        font=FONT_MONO, size=11.5, color=TEAL, bold=False,
    )
    # Remove any risk of tight overlap: move compile cmd slightly up & add live URL
    s1.shapes[13].top = Inches(4.78)
    tb_live = add_textbox(s1, 0.60, 5.06, 5.60, 0.30)
    p = tb_live.text_frame.paragraphs[0]
    set_run(p.add_run(), "Live Demo:  ", font=FONT_BODY, size=11.5, color=RGBColor(0x9F, 0xB6, 0xCC), bold=False)
    set_run(p.add_run(), "https://mediclock-live.vercel.app", font=FONT_BODY, size=11.5, color=CODE_CYAN, bold=True, hyperlink=LIVE_URL)

    # ==========================================================
    # SLIDE 4 — System Architecture / Workflow (match real code)
    # ==========================================================
    s4 = prs.slides[3]
    replace_shape_text(s4.shapes[7], "C terminal, menu-driven", size=11.0)
    replace_shape_text(s4.shapes[9], "fgets() / sscanf()", font=FONT_MONO, size=10.0)
    replace_shape_text(s4.shapes[15], "Slot grouping & stock <= 3", size=11.0)
    replace_shape_text(s4.shapes[23], "Saves medicines.dat &\nwrites schedule.html", size=10.5)
    replace_shape_text(s4.shapes[25], "fopen() / fprintf()", font=FONT_MONO, size=8.6)
    replace_shape_text(s4.shapes[31], "Windows, macOS & Linux\nauto-open in browser", size=10.5)
    replace_shape_text(s4.shapes[35], "Offline C binary   |   medicines.dat persistence   |   Live web demo", size=14.0, color=WHITE, bold=True)
    # Ensure centered alignment for multi-line step descriptions on Slide 4
    for idx in [7, 15, 23, 31, 9, 17, 25, 33, 35]:
        for p in s4.shapes[idx].text_frame.paragraphs:
            p.alignment = PP_ALIGN.CENTER

    # ==========================================================
    # SLIDE 6 — Core Data Structure & Logic (match mediclock.cpp)
    # ==========================================================
    s6 = prs.slides[5]
    replace_shape_text(s6.shapes[7], "mediclock.cpp", font=FONT_MONO, size=11.0, color=RGBColor(0x9F, 0xB6, 0xCC))
    code_lines_s6 = [
        [("struct ", CODE_CYAN), ("Medicine {", CODE_WHITE)],
        [("    char ", CODE_CYAN), ("name[30];", CODE_WHITE)],
        [("    char ", CODE_CYAN), ("dosage[20];", CODE_WHITE)],
        [("    int  ", CODE_CYAN), ("morning;      ", CODE_WHITE), ("/* 1 = yes */", CODE_GRAY)],
        [("    int  ", CODE_CYAN), ("afternoon;", CODE_WHITE)],
        [("    int  ", CODE_CYAN), ("night;", CODE_WHITE)],
        [("    int  ", CODE_CYAN), ("beforeFood;   ", CODE_WHITE), ("/* 1 = before */", CODE_GRAY)],
        [("    int  ", CODE_CYAN), ("stock;        ", CODE_WHITE), ("/* tablets left */", CODE_GRAY)],
        [("};  ", CODE_WHITE), ("// MAX_MEDS = 20, LOW_STOCK = 3", CODE_GRAY)],
        [("", CODE_WHITE)],
        [("if ", CODE_CYAN), ("(meds[i].stock <= LOW_STOCK)", CODE_WHITE)],
        [("    fprintf(fp, ", CODE_WHITE), ("\"<span class=\\\"badge low\\\">\"", CODE_GOLD), (");", CODE_WHITE)],
    ]
    tf6 = s6.shapes[8].text_frame
    tf6.word_wrap = False
    add_code_lines(tf6, code_lines_s6)
    replace_shape_text(s6.shapes[15], "Array of 20 structs + medicines.dat", size=13.0)
    replace_shape_text(s6.shapes[21], "stock <= LOW_STOCK (3) alerts", size=13.0)

    # ==========================================================
    # SLIDE 7 — Real Verified Output (replace mock-up with actual 5-med output)
    # ==========================================================
    s7 = prs.slides[6]
    # Remove old mockup shapes [3..30] safely (keep title [0..2], right cards [31..45], page num [46])
    remove_elements = [s7.shapes[i]._element for i in range(3, 31)]
    for el in remove_elements:
        el.getparent().remove(el)

    replace_shape_text(s7.shapes[2], "Actual generated output from ./mediclock — printable & persistent.", size=15.5)

    # Rebuild browser mockup with REAL schedule.html output (x=0.50, y=1.66, w=5.95, h=3.02)
    add_rect(s7, 0.50, 1.66, 5.95, 3.04, WHITE, radius=0.04, border_color=BORDER, border_pt=1.0, shadow=True)
    # Top chrome bar
    add_rect(s7, 0.50, 1.66, 5.95, 0.34, CHROME, shape_type=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.04)
    add_rect(s7, 0.50, 1.84, 5.95, 0.16, CHROME, shape_type=MSO_SHAPE.RECTANGLE)
    for dx, dc in [(0.66, RED), (0.84, MORNING), (1.02, GREEN)]:
        add_rect(s7, dx, 1.77, 0.11, 0.11, dc, shape_type=MSO_SHAPE.OVAL)
    add_textbox(s7, 1.25, 1.70, 5.05, 0.25, "schedule.html  —  Actual Output (5 medicines)",
                font=FONT_MONO, size=9.5, color=MUTED, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.MIDDLE)

    # Red low-stock alert banner inside mockup
    alert_box = add_rect(s7, 0.65, 2.09, 5.65, 0.27, RED_BG, radius=0.14, border_color=RED, border_pt=1.0)
    tf_a = alert_box.text_frame
    tf_a.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_a.margin_top = tf_a.margin_bottom = Inches(0)
    pa = tf_a.paragraphs[0]
    pa.alignment = PP_ALIGN.CENTER
    set_run(pa.add_run(), "Refill needed for 2 medicine(s) - stock is 3 or less!", font=FONT_BODY, size=8.5, color=RED_DARK, bold=True)

    # 3 real schedule columns
    cols_data = [
        ("MORNING", MORNING, MORNING_BG, 0.65, [
            ("Pantoprazole 40mg", "Dose: 1 capsule", [("Before Food", GREEN, 0.68)]),
            ("Paracetamol 500mg", "Dose: 1 tablet",  [("After Food", MUTED, 0.62), ("Low: 2", RED, 0.44)]),
            ("Metformin 500mg",   "Dose: 1 tablet",  [("After Food", MUTED, 0.62)]),
        ]),
        ("AFTERNOON", AFTERNOON, AFT_BG, 2.57, [
            ("Paracetamol 500mg", "Dose: 1 tablet",  [("After Food", MUTED, 0.62), ("Low: 2", RED, 0.44)]),
            ("Vitamin D3",        "Dose: 1 softgel", [("After Food", MUTED, 0.62), ("Low: 3", RED, 0.44)]),
        ]),
        ("NIGHT", NIGHT, NIGHT_BG, 4.49, [
            ("Paracetamol 500mg", "Dose: 1 tablet",  [("After Food", MUTED, 0.62), ("Low: 2", RED, 0.44)]),
            ("Metformin 500mg",   "Dose: 1 tablet",  [("After Food", MUTED, 0.62)]),
            ("Melatonin 3mg",     "Dose: 1 tablet",  [("After Food", MUTED, 0.62)]),
        ]),
    ]

    for title, hdr_col, bg_col, cx, cards in cols_data:
        cw = 1.81
        add_rect(s7, cx, 2.44, cw, 2.13, bg_col, radius=0.05, border_color=hdr_col, border_pt=1.0)
        hdr = add_rect(s7, cx, 2.44, cw, 0.27, hdr_col, shape_type=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.14)
        tf_h = hdr.text_frame
        tf_h.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf_h.margin_top = tf_h.margin_bottom = Inches(0)
        ph = tf_h.paragraphs[0]
        ph.alignment = PP_ALIGN.CENTER
        set_run(ph.add_run(), title, font=FONT_BODY, size=8.5, color=WHITE, bold=True)

        cy = 2.78
        for med_name, med_dose, badges in cards:
            ch = 0.54
            add_rect(s7, cx + 0.08, cy, cw - 0.16, ch, WHITE, radius=0.09, border_color=BORDER, border_pt=0.6)
            add_textbox(s7, cx + 0.14, cy + 0.03, cw - 0.28, 0.18, med_name,
                        font=FONT_BODY, size=8.4, color=NAVY, bold=True)
            add_textbox(s7, cx + 0.14, cy + 0.19, cw - 0.28, 0.14, med_dose,
                        font=FONT_BODY, size=6.8, color=MUTED)
            bx = cx + 0.14
            for btxt, bcol, bw in badges:
                add_badge(s7, bx, cy + 0.34, bw, 0.16, btxt, bcol, size=6.1)
                bx += bw + 0.05
            cy += ch + 0.055

    add_textbox(s7, 0.50, 4.74, 5.95, 0.26,
                "Verified output from compiled ./mediclock  •  0 compiler warnings (clang -x c -Wall -Wextra)",
                font=FONT_BODY, size=9.5, color=MUTED, italic=True)

    # Update the 3 right-side feature cards on Slide 7 (find by existing text)
    for sh in s7.shapes:
        if sh.has_text_frame:
            t = sh.text_frame.text.strip()
            if t == "GCC, Code::Blocks or VS Code":
                replace_shape_text(sh, "Clang / GCC, Code::Blocks or VS Code", size=10.5)
            elif t == "No Libraries":
                replace_shape_text(sh, "Zero Libraries", size=16.0, bold=True)
            elif t == "Standard C only":
                replace_shape_text(sh, "Standard C + medicines.dat", size=10.5)
            elif t == "Printable":
                replace_shape_text(sh, "Printable & Live", size=16.0, bold=True)
            elif t == "Print-friendly HTML/CSS":
                replace_shape_text(sh, "Print CSS + Vercel live demo", size=10.5)

    # ==========================================================
    # NEW SLIDE 8 — Live Website & Verified Console Result
    # ==========================================================
    s8 = insert_slide_after(prs, 6, prs.slide_layouts[2])  # Content layout

    add_textbox(s8, 0.50, 0.28, 6.00, 0.25, "L I V E   D E M O   &   R E S U L T",
                font=FONT_BODY, size=11.0, color=TEAL, bold=True)
    add_textbox(s8, 0.50, 0.52, 9.00, 0.62, "Live Website & Verified Console Output",
                font=FONT_DISPLAY, size=30.0, color=NAVY, bold=True)
    add_textbox(s8, 0.50, 1.20, 9.00, 0.35,
                "Publicly hosted on Vercel — no login required. Test the C project & results right in the browser.",
                font=FONT_BODY, size=15.0, color=MUTED)

    # Left: Dark macOS terminal window showing REAL ./mediclock output
    add_rect(s8, 0.50, 1.72, 5.75, 3.16, NAVY, radius=0.04, shadow=True)
    # Title bar dots + label
    for dx, dc in [(0.70, RED), (0.89, MORNING), (1.08, GREEN)]:
        add_rect(s8, dx, 1.85, 0.11, 0.11, dc, shape_type=MSO_SHAPE.OVAL)
    add_textbox(s8, 1.32, 1.80, 4.75, 0.22, "zsh  —  ./mediclock  (verified macOS run)",
                font=FONT_MONO, size=9.2, color=RGBColor(0x9F, 0xB6, 0xCC), anchor=MSO_ANCHOR.MIDDLE)

    term_tb = add_textbox(s8, 0.64, 2.08, 5.48, 2.68)
    term_tb.text_frame.word_wrap = False
    term_lines = [
        [("$ clang -x c -Wall -Wextra -o mediclock mediclock.cpp", CODE_GREEN, True)],
        [("$ ./mediclock", CODE_GREEN, True)],
        [("=====================================", CODE_CYAN)],
        [("   MediClock - Medicine Scheduler", CODE_CYAN)],
        [("=====================================", CODE_CYAN)],
        [("  Saved. Total medicines: 5", CODE_GREEN)],
        [("", CODE_WHITE)],
        [("No Name               Dosage     M   A   N   Food   Stock", CODE_GOLD)],
        [("---------------------------------------------------------", CODE_GRAY)],
        [("1  Pantoprazole 40mg  1 capsule  Yes -   -   Before 12", CODE_WHITE)],
        [("2  Paracetamol 500mg  1 tablet   Yes Yes Yes After  2", CODE_WHITE)],
        [("3  Metformin 500mg    1 tablet   Yes -   Yes After  18", CODE_WHITE)],
        [("4  Vitamin D3         1 softgel  -   Yes -   After  3", CODE_WHITE)],
        [("5  Melatonin 3mg      1 tablet   -   -   Yes After  10", CODE_WHITE)],
        [("", CODE_WHITE)],
        [("[!] LOW STOCK: Paracetamol 500mg - only 2 left.", CODE_RED, True)],
        [("[!] LOW STOCK: Vitamin D3 - only 3 left.", CODE_RED, True)],
        [("  schedule.html created successfully.", CODE_GREEN, True)],
    ]
    tf_term = term_tb.text_frame
    tf_term.clear()
    for idx, segs in enumerate(term_lines):
        p = tf_term.paragraphs[0] if idx == 0 else tf_term.add_paragraph()
        p.space_before = Pt(0)
        p.space_after = Pt(0.6)
        for seg in segs:
            txt, col = seg[0], seg[1]
            bld = seg[2] if len(seg) > 2 else False
            r = p.add_run()
            r.text = txt
            r.font.name = FONT_MONO
            r.font.size = Pt(8.1)
            r.font.color.rgb = col
            r.font.bold = bld

    # Right: Live Website card
    add_rect(s8, 6.48, 1.72, 3.02, 3.16, WHITE, radius=0.05, border_color=BORDER, border_pt=0.8, shadow=True)
    # Public live badge
    add_badge(s8, 6.72, 1.94, 1.85, 0.25, "●  LIVE  •  PUBLIC ACCESS", TEAL_LIGHT, fg_color=RGBColor(0x0A, 0x6E, 0x6E), size=7.8)
    add_textbox(s8, 6.72, 2.27, 2.54, 0.36, "Live Web Demo",
                font=FONT_DISPLAY, size=18.5, color=NAVY, bold=True)

    # Clickable URL button (light surface so hyperlink text has crisp contrast in PowerPoint & LibreOffice)
    url_btn = add_rect(s8, 6.72, 2.69, 2.54, 0.42, TEAL_LIGHT, radius=0.18, border_color=TEAL, border_pt=1.4)
    tf_u = url_btn.text_frame
    tf_u.word_wrap = False
    tf_u.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_u.margin_left = tf_u.margin_right = Inches(0.06)
    pu = tf_u.paragraphs[0]
    pu.alignment = PP_ALIGN.CENTER
    set_run(pu.add_run(), "mediclock-live.vercel.app  ↗", font=FONT_BODY, size=10.5, color=TEAL, bold=True, hyperlink=LIVE_URL)

    features = [
        "Add, refill & delete medicines live",
        "Exact schedule.html & .dat views",
        "Interactive console (choices 1–5)",
        "313-line C source + download",
    ]
    fy = 3.24
    for feat in features:
        add_rect(s8, 6.74, fy + 0.06, 0.12, 0.12, GREEN, shape_type=MSO_SHAPE.OVAL)
        add_textbox(s8, 6.94, fy, 2.34, 0.26, feat, font=FONT_BODY, size=10.3, color=NAVY)
        fy += 0.31

    # Direct sub-routes note
    add_rect(s8, 6.72, 4.50, 2.54, 0.26, INNER_BG, radius=0.18)
    add_textbox(s8, 6.76, 4.51, 2.46, 0.24, "/schedule.html   •   /sample-output.txt",
                font=FONT_MONO, size=7.2, color=MUTED, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)

    # Slide number for new slide 8
    add_textbox(s8, 9.00, 5.22, 0.50, 0.25, "8", font=FONT_BODY, size=10.0, color=MUTED, align=PP_ALIGN.RIGHT)

    # ==========================================================
    # SLIDE 9 (was 8) — Applications & Future Scope
    # ==========================================================
    s9 = prs.slides[8]
    for sh in s9.shapes:
        if sh.has_text_frame:
            t = sh.text_frame.text.strip()
            if t == "Printable timetables handed to patients.":
                replace_shape_text(sh, "Printable timetables and shareable live web links for patients.", size=12.5)
            elif t == "Saved Database File":
                replace_shape_text(sh, "Edit, Delete & Search", size=17.0, bold=True)
            elif t == "Read prescriptions from a stored data file.":
                replace_shape_text(sh, "Modify saved doses, remove stopped meds, and filter by name.", size=12.5)
            elif t == "8":
                replace_shape_text(sh, "9", size=10.0, color=MUTED)

    # ==========================================================
    # SLIDE 10 (was 9) — Conclusion & Learning Outcomes
    # ==========================================================
    s10 = prs.slides[9]
    for sh in s10.shapes:
        if sh.has_text_frame:
            t = sh.text_frame.text.strip()
            if t == "Built a working menu-driven schedule generator":
                replace_shape_text(sh, "Built a menu-driven scheduler with medicines.dat persistence", size=13.5)
            elif t == "Learned modular design and linked C output to HTML/CSS":
                replace_shape_text(sh, "Linked C output to HTML/CSS and deployed a live Vercel demo", size=13.5)
            elif t == "9":
                replace_shape_text(sh, "10", size=10.0, color=MUTED)

    # ==========================================================
    # SLIDE 11 (was 10) — Meet the Team
    # ==========================================================
    s11 = prs.slides[10]
    for sh in s11.shapes:
        if sh.has_text_frame and sh.text_frame.text.strip() == "10":
            replace_shape_text(sh, "11", size=10.0, color=MUTED)

    # ==========================================================
    # SLIDE 12 (was 11) — Thank You (add clickable live link)
    # ==========================================================
    s12 = prs.slides[11]
    tb_end_link = add_textbox(s12, 0.50, 3.88, 9.00, 0.35, align=PP_ALIGN.CENTER)
    p_end = tb_end_link.text_frame.paragraphs[0]
    p_end.alignment = PP_ALIGN.CENTER
    set_run(p_end.add_run(), "Live Demo:  ", font=FONT_BODY, size=14.0, color=RGBColor(0x9F, 0xB6, 0xCC))
    set_run(p_end.add_run(), "https://mediclock-live.vercel.app", font=FONT_BODY, size=14.0, color=CODE_CYAN, bold=True, hyperlink=LIVE_URL)

    out_path = "MediClock Presentation v4.pptx"
    prs.save(out_path)
    print(f"Saved {out_path} ({len(prs.slides)} slides)")


if __name__ == "__main__":
    main()

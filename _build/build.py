"""Generates every page of the site from the content below.

    python3 _build/build.py

Edit text here, not in the generated .html files. (GitHub Pages ignores folders starting with "_".)
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
VERSION = 'v3.0.0'  # shown in the footer; keep in step with the git tag

NAV = [  # key, file, label, title-suffix, demo scripts
    ('home', 'index.html', 'Home', None, ['auxnet']),
    ('education', 'education.html', 'Education', 'Education', ['fourier']),
    ('experience', 'experience.html', 'Experience', 'Experience', ['optim']),
    ('research', 'research.html', 'Research', 'Research', ['pinn', 'auxetic']),
    ('projects', 'projects.html', 'Projects', 'Projects', ['gpr']),
    ('achievements', 'achievements.html', 'Achievements', 'Achievements', ['lorenz']),
    ('certifications', 'certifications.html', 'Credentials', 'Credentials', ['attn']),
    ('contact', 'contact.html', 'Contact', 'Contact', ['scope']),
]

# Each page's figure is drawn full-screen behind the content: (demo, fig no., title, hint, switch-in selector)
BACKDROPS = {
    'education': [('fourier', 2, 'Fourier epicycles', '140 rotating circles redraw each shape · scroll winds the phase', None)],
    'experience': [('optim', 3, 'Optimisers descending Himmelblau’s function', 'move your cursor to release new particles', None)],
    'research': [('pinn', 4, 'A physics-informed network, training live', 'each ribbon is a training snapshot · move to tilt', None),
                 ('auxetic', 5, 'Auxetic lattice: negative Poisson’s ratio', 'your cursor indents the lattice', '.sec-conf')],
    'projects': [('gpr', 6, 'Gaussian process regression', 'your cursor is one more observation', None)],
    'achievements': [('lorenz', 7, 'Lorenz attractor: five paths, 10⁻⁶ apart', 'move to change the viewing angle', None)],
    'certifications': [('attn', 8, 'Self-attention between drifting tokens', 'your cursor is a query token', None)],
    'contact': [('scope', 9, 'Oscilloscope in X–Y mode', 'move across the page to change a : b', None)],
}

EMAIL = 'vishal.singh@mailbox.tu-dresden.de'
GITHUB = 'https://github.com/vsingh10'
LINKEDIN = 'https://www.linkedin.com/in/vishal-singh10/'
SCHOLAR = 'https://scholar.google.com/citations?user=NOD9Y0UAAAAJ&amp;hl=en'
EXT = 'target="_blank" rel="noopener"'


def esc_attr(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;').replace('>', '&gt;')



# ───────────────────────── page shell ─────────────────────────
def page(key, body):
    _, fname, _, suffix, demos = next(n for n in NAV if n[0] == key)
    title = 'Vishal Singh · Scientific Machine Learning'
    if suffix:
        title = f'{suffix} · {title}'
    links = '\n'.join(
        f'        <a href="{f}"' + (' aria-current="page"' if k == key else '') + f'>{label}</a>'
        for k, f, label, _, _ in NAV[1:]
    )
    pages = [n for n in NAV if '#' not in n[1]]  # real pages, in order
    pi = [n[0] for n in pages].index(key)
    nxt = pages[pi + 1] if pi + 1 < len(pages) else pages[0]
    scripts = '\n'.join(f'  <script src="js/{d}.js"></script>' for d in demos)
    backdrop = ''
    if key in BACKDROPS:
        layers = '\n'.join(
            f'  <div class="backdrop" data-demo="{d}" data-no="Fig. {n}" data-title="{esc_attr(t)}" data-hint="{esc_attr(h)}"'
            + (f' data-after="{a}"' if a else '') + ' aria-hidden="true"><canvas></canvas></div>'
            for d, n, t, h, a in BACKDROPS[key])
        backdrop = f'''{layers}
  <div class="backdrop-scrim" aria-hidden="true"></div>
'''
    return f'''<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <meta name="description" content="Vishal Singh, M.Sc. student in Computational Modeling and Simulation at TU Dresden. Scientific machine learning, LLMs and AI agents for science and engineering. Every page has a live experiment." />
  <meta name="theme-color" content="#0b0c10" />
  <link rel="icon" href="favicon.ico" sizes="48x48" />
  <link rel="icon" type="image/png" sizes="32x32" href="assets/icons/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="assets/icons/favicon-192.png" />
  <link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png" />
  <script>try{{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}}catch(e){{}}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600&amp;family=Inter:wght@400;500;600&amp;family=JetBrains+Mono:wght@400;500&amp;display=swap"
    rel="stylesheet" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" />
  <link rel="stylesheet" href="styles.css" />
</head>

<body class="page-{key}{' has-backdrop' if backdrop else ''}">
  <a class="skip" href="#main">Skip to content</a>
{backdrop}
  <header class="site-header">
    <div class="scroll-progress" aria-hidden="true"></div>
    <div class="wrap header-inner">
      <a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">Ψ</span>Vishal Singh</a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
        <span></span><span></span>
      </button>
      <nav class="site-nav" id="site-nav" aria-label="Main">
{links}
      </nav>
      <button class="theme-toggle" type="button" aria-label="Switch to light theme" title="Switch theme">
        <i class="fas fa-moon" aria-hidden="true"></i><i class="fas fa-sun" aria-hidden="true"></i>
      </button>
    </div>
  </header>

  <main id="main">
{body.rstrip()}
  </main>

  <nav class="wrap next-page" aria-label="Next page">
    <a href="{nxt[1]}"><span class="kicker">Next</span><span class="next-title">{nxt[2]} <span aria-hidden="true">→</span></span></a>
  </nav>

  <footer class="site-footer">
    <div class="wrap footer-inner">
      <p>© 2026 Vishal Singh <span class="site-version">{VERSION}</span></p>
      <ul class="social">
        <li><a href="{GITHUB}" {EXT}><i class="fab fa-github" aria-hidden="true"></i>GitHub</a></li>
        <li><a href="{LINKEDIN}" {EXT}><i class="fab fa-linkedin-in" aria-hidden="true"></i>LinkedIn</a></li>
        <li><a href="{SCHOLAR}" {EXT}><i class="fas fa-graduation-cap" aria-hidden="true"></i>Scholar</a></li>
        <li><a href="mailto:{EMAIL}"><i class="fas fa-envelope" aria-hidden="true"></i>Email</a></li>
      </ul>
    </div>
  </footer>

  <script src="main.js"></script>
{scripts}
</body>

</html>
'''


def head(num, kicker, title, lede):
    return f'''
    <header class="page-head wrap">
      <div class="ph-text">
        <p class="kicker"><span class="mono">§{num:02d}</span> {kicker}</p>
        <h1>{title}</h1>
        <p class="lede">{lede}</p>
      </div>
    </header>
'''


def section(label, inner, cls=''):
    return f'''
    <section class="section wrap {cls}">
      <h2 class="section-label">{label}</h2>
      <div class="section-body">
{inner.rstrip()}
      </div>
    </section>
'''


def ul(items, cls='list'):
    return f'<ul class="{cls}">\n' + '\n'.join(f'          <li>{i}</li>' for i in items) + '\n        </ul>'


def tags(items):
    return '<ul class="tags">' + ''.join(f'<li>{t}</li>' for t in items) + '</ul>'


# ───────────────────────── HOME ─────────────────────────
news = [
    ('Oct 2026', 'Started an M.Sc. at TU Dresden',
     'Computational Modeling and Simulation (Computational Engineering track) at Technische Universität Dresden, Germany.'),
    ('2026', 'Patent published',
     'System and Method for Controlling Artificial Intelligence Agents in Edge Devices Using Run Allowance Counter. Application No. 202641030691, published in Journal No. 13/2026.'),
    ('Jan 2026', 'Two papers at I4AM, IISc Bengaluru',
     'Presented work on AI-based design of optimal auxetic metamaterials and on piezoelectric auxetic energy harvesters, both to be published by Springer Nature as book chapters.'),
    ('Jan 2026', 'IOCL Meritorious Academic Performance Award',
     'Awarded by Indian Oil Corporation Limited for outstanding performance in B.E. Mechanical Engineering.'),
    ('Nov 2025', 'Preprint: Neural Optimization Machine',
     'Neural Optimization Machine for Analytical Function Optimization, applied to auxetic metamaterial design, now on Research Square.'),
]
news_html = '\n'.join(f'''        <li class="nf-item"{' hidden' if i else ''}>
          <p class="nf-date mono">{m}</p>
          <h3 class="nf-title">{t}</h3>
          <p class="nf-text">{d}</p>
        </li>''' for i, (m, t, d) in enumerate(news))
_cur = ' aria-current="true"'
news_dots = ''.join(f'<button type="button" class="nf-dot" aria-label="News item {i + 1}"{_cur if i == 0 else ""}></button>' for i in range(len(news)))
news_float = f'''
    <aside class="news-float" aria-label="Recent news">
      <button type="button" class="nf-pill" aria-expanded="true" aria-controls="nf-card">
        <span class="nf-live" aria-hidden="true"></span>News <span class="nf-count mono">{len(news)}</span>
      </button>
      <div class="nf-card" id="nf-card">
        <div class="nf-head">
          <p class="nf-label mono"><span class="nf-live" aria-hidden="true"></span>Recent news</p>
          <button type="button" class="nf-min" aria-label="Minimise news">&minus;</button>
        </div>
        <ol class="nf-list">
{news_html}
        </ol>
        <div class="nf-foot">
          <button type="button" class="nf-prev" aria-label="Previous news item">&larr;</button>
          <div class="nf-dots">{news_dots}</div>
          <button type="button" class="nf-next" aria-label="Next news item">&rarr;</button>
        </div>
      </div>
    </aside>
'''

home = f'''
    <section class="hero" data-demo="auxnet">
      <canvas class="hero-canvas" role="img" aria-label="Interactive art: waves of stretch spread through an auxetic lattice, opening its cells, while its joints fire like neurons. Move the cursor to open the cells; click to send a wave."></canvas>
      <div class="hero-shade" aria-hidden="true"></div>
      <div class="wrap hero-inner">
        <div class="hero-text">
          <p class="kicker">Scientific Machine Learning · LLMs &amp; AI Agents</p>
          <h1 class="hero-name">Vishal <em>Singh</em></h1>
          <p class="lede">I build physics-aware AI: scientific ML models for mechanics and metamaterial design, and
            LLMs and AI agents that put that knowledge to work in science and engineering. My experience spans academic
            research, engineering, healthcare and industrial software.</p>
          <div class="actions">
            <a href="assets/Vishal_Resume.pdf" class="btn" download>Download CV</a>
            <a href="research.html" class="btn btn-ghost">Research</a>
            <span class="actions-sep" aria-hidden="true"></span>
            <a href="{GITHUB}" {EXT} class="btn-icon" aria-label="GitHub" title="GitHub"><i class="fab fa-github" aria-hidden="true"></i></a>
            <a href="{LINKEDIN}" {EXT} class="btn-icon" aria-label="LinkedIn" title="LinkedIn"><i class="fab fa-linkedin-in" aria-hidden="true"></i></a>
            <a href="{SCHOLAR}" {EXT} class="btn-icon" aria-label="Google Scholar" title="Google Scholar"><i class="fas fa-graduation-cap" aria-hidden="true"></i></a>
            <a href="mailto:{EMAIL}" class="btn-icon" aria-label="Email" title="Email"><i class="fas fa-envelope" aria-hidden="true"></i></a>
          </div>
          <ul class="hero-now mono" aria-label="Currently">
            <li class="is-active">M.Sc. Computational Modeling and Simulation at TU Dresden</li>
            <li class="is-active">SciML researcher at AIMS Lab, IIITDM</li>
            <li class="is-active">Based in Dresden, Germany</li>
          </ul>
        </div>
        <figure class="hero-portrait">
          <img src="assets/portrait-960.jpg" srcset="assets/portrait-960.jpg 960w, assets/portrait-1600.jpg 1600w" sizes="(max-width: 900px) 92vw, 30rem" width="1600" height="1200" alt="Vishal Singh in front of the Louvre pyramid at night" />
          <figcaption>“Decisions determine destiny.”</figcaption>
        </figure>
      </div>
      <a href="#about" class="scroll-cue" aria-label="Scroll down to About">
        <span class="sc-label mono">Scroll</span>
        <svg class="sc-arrow" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </a>
    </section>

'''  # the About section and the news box are appended below, once `about` exists

# ───────────────────────── ABOUT ─────────────────────────
interests = [
    ('Physics-informed and data-driven surrogates',
     ['PINNs', 'Neural operators', 'KANs']),
    ('Generative models for materials and structural design',
     ['Inverse design', 'Metamaterials', 'Generative AI']),
    ('LLMs and agents for science and engineering',
     ['LLMs', 'AI agents', 'Workflows']),
    ('Scientific machine learning',
     ['SciML', 'Differential equations', 'Interpretability']),
]

stack = [
    ('Languages', 'Python, C++, Julia, MATLAB, LaTeX, SQL'),
    ('LLM tools &amp; frameworks', 'LangChain, DSPy, Unsloth, Hugging Face, Phoenix Arize, MLflow, Langfuse'),
    ('Frameworks', 'PyTorch, TensorFlow, Keras, OpenCV, Streamlit'),
    ('Libraries', 'Pandas, NumPy, Scikit-Learn, Matplotlib, Seaborn, PySINDy'),
    ('Developer tools', 'Git, VS Code, Google Colab, Jupyter Notebook, Docker'),
    ('Software', 'Power BI, Microsoft Excel, Creo Parametric, Ansys, AutoCAD'),
]

about = f'''
    <header class="page-head wrap about-head" id="about">
      <div class="ph-text">
        <p class="kicker"><span class="mono">§02</span> About</p>
        <h2 class="ph-title">A mechanical engineer turned <em>ML researcher.</em></h2>
        <p class="lede">From continuum mechanics to training neural networks that solve PDEs, always on the bridge between physics and data.</p>
      </div>
    </header>
''' + f'''
    <section class="section wrap about-split">
      <div class="about-col">
        <h2 class="section-label">Background</h2>
        <div class="section-body">
        <p class="prose-lg">Currently an <strong>M.Sc. student in Computational Modeling and Simulation at
          <a href="https://tu-dresden.de/" {EXT}>TU Dresden</a></strong> and a <strong>part-time SciML researcher at
          <a href="https://aims-research-lab.github.io/" target="_blank" rel="noopener">AIMS Lab, IIITDM Kancheepuram</a></strong>
          under the guidance of <a href="https://www.iiitdm.ac.in/people/faculty/rajnish.mallick@iiitdm.ac.in" target="_blank" rel="noopener">Dr. Rajnish Mallick</a>, working where physics meets machine learning: scientific ML models,
          LLMs and AI agents for science and engineering. The path here runs through a B.E. in Mechanical Engineering at
          <a href="https://www.thapar.edu/" {EXT}>Thapar Institute of Engineering and Technology</a> (CGPA 9.00/10,
          top 10%) and a year shipping LLM agents for healthcare in production. That mix is the edge: writing down the
          governing equations, training the model and putting it in front of real users.</p>
        </div>
      </div>
      <div class="about-col">
        <h2 class="section-label">Tech stack</h2>
        <div class="section-body">
        <dl class="deflist">
''' + '\n'.join(f'          <div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in stack) + '''
        </dl>
        </div>
      </div>
    </section>
    <section class="section wrap about-interests">
        <h2 class="section-label">Research interests</h2>
        <div class="section-body">
        <ol class="interest-list">
''' + '\n'.join(f'          <li><span class="il-num mono">{i:02d}</span><span class="il-title">{t}</span></li>' for i, (t, tg) in enumerate(interests, 1)) + f'''
        </ol>
        </div>
    </section>
'''

# ───────────────────────── EDUCATION ─────────────────────────
courses = ['Artificial Intelligence', 'Advanced Calculus', 'Linear Algebra', 'Complex Analysis', 'Differential Equations',
           'Fourier Transform', 'Laplace Transform', 'Manufacturing', 'Strength of Materials', 'Theory of Machines',
           'Fluid Mechanics', 'Optimization Methods', 'Numerical Analysis', 'Material Science', 'Mechatronic Systems',
           'Computer-Aided Design &amp; Analysis', 'Thermodynamics', 'Industrial Engineering', 'Automobile Engineering',
           'Vehicle Dynamics', 'Machine Design', 'Graph Theory', 'Fluid Machines', 'Heat Transfer',
           'Dynamics &amp; Vibrations', 'Internet of Things', 'Machine Learning', 'Operations Management',
           'Deep Learning', 'Computer Vision', 'Julia for Machine Learning', 'AI for Science and Engineering',
           'LLM Engineering', 'Introduction to Software Engineering']

# Coursework, grouped by degree. Add TU Dresden modules to `msc_courses` as you take them;
# a group with no courses is left out of the page.
msc_courses = ['High Performance Computing', 'Machine Learning', 'Stochastic Modeling and Simulation',
               'Computational Fluid Dynamics', 'Finite Element Methods', 'Scientific Software Engineering',
               'Advanced Topics in Finite Element Analysis', 'Multi-Body Dynamics', 'Multifield Problems',
               'Digitization and Data Analytics', 'Computer Vision', 'Practical Aspects of Simulation',
               'Introduction to Computational Aerodynamics']

degrees = [
    dict(key='msc', badge='M.Sc.', dates='Oct 2026 – present',
         title='<span class="deg-name">Master of Science,</span> Computational Modeling and Simulation',
         school='Technische Universität Dresden, Germany', url='https://tu-dresden.de/',
         logo=('assets/logos/tud-logo-vertical.png', 'assets/logos/tud-logo.png'),
         note='Track: <strong>Computational Engineering</strong>',
         highlights=[], courses=msc_courses),
    dict(key='be', badge='B.E.', dates='Aug 2021 – Jul 2025',
         title='<span class="deg-name">Bachelor of Engineering,</span> Mechanical Engineering',
         school='Thapar Institute of Engineering &amp; Technology, Patiala', url='https://www.thapar.edu/',
         logo=('assets/logos/thapar-logo-vertical.png', 'assets/logos/thapar-logo.png'),  # (rotated spine, upright for phones)
         note='<span class="big-num">9.00</span> / 10 CGPA · overall 90%',
         highlights=['Top 10% of department', '2× Dean’s Merit List', 'Two Merit Scholarships',
                     'Capstone: Semi-autonomous water-cleaning robot'],
         courses=courses),
]

extracurricular = [
    ('Nov 2022 – Oct 2023', 'Air Wing Cadet', 'National Cadet Corps (NCC)', ''),
    ('Feb 2022 – Mar 2024', 'SOMIE', 'Society of Mechanical and Industrial Engineers',
     'Organised technical workshops and seminars.'),
    ('Nov 2022 – Mar 2024', 'MARS', 'Mechatronics and Robotics Society',
     'Robotics projects, workshops and events.'),
]


def light(src):
    """the light-theme twin of a recoloured logo: name.png -> name-light.png"""
    return src[:-4] + '-light.png'


def degree_html(d):
    hl = ('\n            <ul class="deg-hl">' + ''.join(f'<li>{h}</li>' for h in d['highlights']) + '</ul>') if d['highlights'] else ''
    cw = ''
    if d['courses']:
        cw = f'''
          <div class="deg-courses">
            <p class="deg-sub mono">Coursework <span>{len(d['courses'])}</span></p>
            <ul class="deg-chips">{''.join(f'<li>{c}</li>' for c in d['courses'])}</ul>
          </div>'''
    spine, has_logo = '', ''
    if d.get('logo'):
        vertical, upright = d['logo']
        has_logo = ' has-logo'
        spine = f'''
          <a class="deg-spine" href="{d['url']}" {EXT}><picture class="on-dark">
            <source media="(max-width: 900px)" srcset="{upright}" />
            <img src="{vertical}" alt="{d['school']} logo" loading="lazy" />
          </picture><picture class="on-light">
            <source media="(max-width: 900px)" srcset="{light(upright)}" />
            <img src="{light(vertical)}" alt="{d['school']} logo" loading="lazy" />
          </picture></a>'''
    return f'''        <article class="deg deg-{d['key']}{has_logo}">{spine}
          <div class="deg-info">
            <div class="deg-top"><span class="deg-badge mono">{d['badge']}</span><span class="deg-dates mono">{d['dates']}</span></div>
            <h3 class="deg-title">{d['title']}</h3>
            <p class="entry-org"><a href="{d['url']}" {EXT}>{d['school']}</a></p>
            <p class="deg-note">{d['note']}</p>{hl}
          </div>{cw}
        </article>'''


education = head(3, 'Education', 'Foundation in <em>rigor and curiosity.</em>',
                 'Mechanical engineering laid the foundation for modelling the physical world; computational engineering at TU Dresden adds the tools to simulate it.') \
    + section('Degrees', '        <div class="deg-list">\n' + '\n'.join(degree_html(d) for d in degrees) + '\n        </div>') \
    + section('Extracurricular', '        <div class="cards extra-cards">\n' + '\n'.join(
        f'''          <article class="card">
            <p class="card-num">{dt}</p>
            <h3 class="card-title">{t}</h3>
            <p class="extra-org">{org}</p>{f'<p>{txt}</p>' if txt else ''}
          </article>''' for dt, t, org, txt in extracurricular) + '\n        </div>')

# ───────────────────────── EXPERIENCE ─────────────────────────
jobs = [
    ('Jul – Sep 2026', 'Junior Data Scientist', 'DIX Systems Labs (an SBX Group company, Tokyo) · Remote, Hyderabad',
     'AI agents and production ML features for healthcare and industrial software.',
     ['Built AI agents that automatically find and correct errors in digitised hospital documents (medicine names, doctor names and medical shorthand), improving medical-record accuracy',
      'Built and launched features across two industrial platforms (Next.js, MongoDB, JWT, Python, AWS S3, MLflow): secure user access, automated data extraction and self-retraining ML pipelines'],
     ['AI agents', 'Next.js', 'MongoDB', 'AWS S3', 'MLflow'], ('24+', 'updates shipped across 7 systems')),
    ('Oct 2025 – Jun 2026', 'Junior Data Scientist', 'Vikasietum Technology (engineering partner of SBX Corp., Japan) · Pune',
     'LLM-based healthcare applications, from evaluation to deployment.',
     ['Designed and benchmarked evaluation pipelines for medical dialogue systems, optimising prompts and assessing model reliability, safety and explainability on domain-specific data',
      'Built, tested and deployed autonomous agents for real-world healthcare use cases, and optimised core pipelines for performance and scalability'],
     ['LLMs', 'Evaluation', 'Agents', 'Healthcare'], ('8+', 'autonomous agents developed')),
    ('Apr 2025 – Present', 'SciML Intern', 'Indian Institute of Science &amp; IIITDM Kancheepuram · Part-time, remote',
     'Research at the NMCAD and AIMS Labs on auxetic metamaterial optimisation, fatigue crack growth modelling and Industry 4.0 applications.',
     ['Developing PINNs, neural operators and Kolmogorov–Arnold networks for engineering and scientific-computing problems',
      'Contributed to 2 submitted journal manuscripts and 2 accepted conference papers'],
     ['PINN', 'Neural operators', 'KAN', 'Metamaterials'], ('2 + 2', 'submitted journal + accepted conference papers')),
    ('Jan – Mar 2025', 'Machine Learning Intern', 'JuliaHub · Bengaluru',
     'Surrogate modelling with JuliaSimSurrogates and Surrogatize.jl.',
     ['Reproduced the core pipeline results (DataGeneration, Preprocessing, DigitalEcho) from JuliaSimSurrogates and wrote deployment documentation for the GUI team covering the MTK model workflow',
      'Implemented gradient testing in Surrogatize.jl, cutting test execution from 3 hours to 1.5 hours'],
     ['Julia', 'Surrogate models', 'ModelingToolkit'], ('−50%', 'test runtime')),
    ('Oct 2024 – Apr 2025', 'Samsung PRISM Intern', 'Samsung R&amp;D Institute · Remote, Bengaluru',
     'A video-generation framework built on diffusion models, mentored by researchers from Samsung’s Visual Intelligence Team.',
     ['Generates 720p video at 30 FPS with improved temporal consistency'],
     ['Diffusion models', 'Video generation'], ('720p', 'at 30 FPS')),
    ('Feb 2024 – Jun 2025', 'Undergraduate Research Assistant', 'Thapar Institute of Engineering and Technology · Hybrid, Patiala',
     'Interdisciplinary research spanning aerospace engineering, biomedical engineering and computational solid mechanics.',
     ['Applied scientific machine learning, especially PINNs, to problems in mechanics and healthcare',
      'Outcomes: one published paper, one conference presentation and one patent application'],
     ['PINN', 'Biomedical', 'Solid mechanics'], None),
    ('Jun – Aug 2024', 'MITACS Globalink Research Intern', 'École Polytechnique de Montréal · Fully funded, Canada',
     'Project: Fourier Neural Operator for predicting flow in porous media.',
     ['Engineered predictive frameworks with FNO, Physics-Informed Neural Operator and DeepONet to approximate flow dynamics; FNO was the most accurate'],
     ['FNO', 'PINO', 'DeepONet'], ('89%', 'FNO accuracy')),
    ('Jun 2023 – Jun 2024', 'Deep Learning Intern', 'SMICR Group, IIT Delhi · Hybrid, New Delhi',
     'Project: qualitative prediction of boundary-layer thickness via machine learning.',
     ['Implemented a Fourier Neural Operator to predict boundary-layer thickness over a T106A low-pressure turbine blade across Mach numbers',
      'Captured complex spatial dependencies in boundary-layer data using Fourier transforms and deep learning',
      'Built ANN models to predict skin friction, pressure coefficient and boundary-layer distribution along the blade surface'],
     ['FNO', 'ANN', 'Turbomachinery'], ('91%', 'FNO accuracy')),
]


# Organisation logos for Experience, matched on text in the org line: (match, file in assets/logos/exp/, name).
# Files listed in seal_logos are detailed round seals and are drawn larger than wordmarks.
job_logos = [
    ('DIX Systems', 'dix.png', 'DIX Systems Labs'),
    ('Vikasietum', 'vikasietum.png', 'Vikasietum Technology'),
    ('Indian Institute of Science', 'iisc.png', 'Indian Institute of Science'),
    ('JuliaHub', 'juliahub.png', 'JuliaHub'),
    ('Samsung', 'samsung.png', 'Samsung Research'),
    ('Thapar', 'thapar.png', 'Thapar Institute of Engineering and Technology'),
    ('Polytechnique', 'polytechnique.png', 'Polytechnique Montréal'),
    ('IIT Delhi', 'iitd.png', 'IIT Delhi'),
]
seal_logos = {'iisc.png', 'iitd.png'}

# Organisation websites for Experience: (exact text in the org line to link, url). The logo links to the first match.
job_sites = [
    ('DIX Systems Labs', 'https://www.sbx-india.com/'),
    ('Vikasietum Technology', 'https://vikasietum.com/'),
    ('SBX Group', 'https://sbx-corp.com/'),
    ('SBX Corp.', 'https://sbx-corp.com/'),
    ('Indian Institute of Science', 'https://iisc.ac.in/'),
    ('IIITDM Kancheepuram', 'https://www.iiitdm.ac.in/'),
    ('JuliaHub', 'https://juliahub.com/'),
    ('Samsung R&amp;D Institute', 'https://research.samsung.com/sri-b'),
    ('Thapar Institute of Engineering and Technology', 'https://www.thapar.edu/'),
    ('École Polytechnique de Montréal', 'https://www.polymtl.ca/'),
    ('IIT Delhi', 'https://home.iitd.ac.in/'),
]


def job_html(d, r, o, desc, b, t, stat):
    stat_html = f'<p class="stat"><span class="big-num">{stat[0]}</span>{stat[1]}</p>' if stat else ''
    logo = next((''.join(f'''<img class="entry-logo {cls}{' is-seal' if f in seal_logos else ''}" src="assets/logos/exp/{src}" alt="{n} logo" loading="lazy" />'''
                         for cls, src in (('on-dark', f), ('on-light', light(f))))
                 for m, f, n in job_logos if m in o), '')
    sites = [(n, u) for n, u in job_sites if n in o]
    for n, u in sites:
        o = o.replace(n, f'<a href="{u}" {EXT}>{n}</a>', 1)
    if logo:
        logo = f'''
            <a class="entry-logo-link" href="{sites[0][1]}" {EXT}>{logo}</a>''' if sites else '\n            ' + logo
    return f'''        <article class="entry exp-entry">
          <div class="entry-side">
            <p class="entry-meta">{d}</p>{logo}
          </div>
          <div>
            <h3 class="entry-title">{r}</h3>
            <p class="entry-org">{o}</p>
            {stat_html}
            <p>{desc}</p>
            {ul(b)}
            {tags(t)}
          </div>
        </article>'''



experience = head(4, 'Experience', 'Eight roles across <em>research labs and industry.</em>',
                  'From neural operators for fluid flow, through physics-informed networks, surrogate models and diffusion models, to LLM agents shipped in production.') \
    + section('Positions', '        <div class="entries">\n' + '\n'.join(job_html(*j) for j in jobs) + '\n        </div>')

# ───────────────────────── RESEARCH ─────────────────────────
ME = '<strong>Vishal Singh</strong>'


interests_html = '''        <p class="prose-lg interests-lead"><em>AI for Science</em>, <em>inverse design</em> and <em>generative AI</em>, along four threads:</p>
        <div class="cards interest-cards">
''' + '\n'.join(f'''          <article class="card">
            <div class="card-top"><span class="card-num">{i:02d}</span></div>
            <h3 class="card-title">{t}</h3>
            {tags(tg)}
          </article>''' for i, (t, tg) in enumerate(interests, 1)) + '''
        </div>'''


def pubs(items):
    out = []
    for t, authors, venue, status, link in items:
        tag = ''
        if status:
            cls = ' tag-pending' if status in ('Under review', 'In progress', 'Preprint', 'Forthcoming', 'In preparation') else ''
            tag = f'<span class="status{cls}">{status}</span>'
        doi = f' <a class="pub-link" href="{link}" {EXT}>DOI ↗</a>' if link and link.startswith('https://doi.org') else (f' <a class="pub-link" href="{link}" {EXT}>Link ↗</a>' if link else '')
        venue_html = f'<p class="pub-venue">{venue}{doi}</p>' if venue or doi else ''
        out.append(f'''          <li>
            <h3 class="pub-title">{t}</h3>
            <p class="pub-authors">{authors}</p>
            {venue_html}
            {tag}
          </li>''')
    return '        <ol class="pubs">\n' + '\n'.join(out) + '\n        </ol>'




research = head(5, 'Research', 'Papers, patents and <em>book chapters.</em>',
                f'Scientific machine learning and AI agents for engineering and healthcare. The complete list lives on <a href="{SCHOLAR}" {EXT}>Google Scholar</a>.') \
    + section('Research interests', interests_html) \
    + section('Journal articles &amp; preprints', pubs([
        ('Physics-Informed Neural Network for Solving a One-Dimensional Solid Mechanics Problem',
         '<strong>Singh, V.</strong>, Harursampath, D., Dhawan, S., Sahni, M., Saxena, S., Mallick, R.',
         '<em>Modelling</em>, 2024, 5, 1532–1549', 'Published', 'https://doi.org/10.3390/modelling5040080'),
        ('Neural Optimization Machine for Analytical Function Optimization: Application to Auxetic Metamaterial Design',
         f'{ME}, Rajnish Mallick, Dineshkumar Harursampath, et al.',
         'Research Square, 21 November 2025 (Version 1)', 'Preprint', 'https://doi.org/10.21203/rs.3.rs-7924648/v1'),
        ('Dual-Branch xLSTM-PINN with Temporal Attention for Lithium-Ion Battery State of Health Prediction and Symbolic Interpretability',
         ME, 'Submitted to <em>Engineering Applications of Artificial Intelligence</em>', 'Under review', None),
    ])) \
    + section('Book chapter', pubs([
        ('PINN Framework for Advection-Diffusion Models', f'Rani, P., Dhawan, S., {ME}',
         '<em>Strategic Approaches to Problem Solving in Science and Engineering</em>, CRC Press, pp. 146–161', 'Published', 'https://doi.org/10.1201/9781003521389-12'),
    ])) \
    + section('Conference papers', pubs([
        ('An Artificial Intelligence-Based Design Framework of Optimal Auxetic Metamaterial Structures', ME,
         'I4AM, Indian Institute of Science, Bengaluru · 8–9 January 2026. To be published by Springer Nature as a book chapter', 'Forthcoming', None),
        ('Design and Development of Piezoelectric Auxetic Energy Harvesting Devices for Engineering Applications', ME,
         'I4AM, Indian Institute of Science, Bengaluru · 8–9 January 2026. To be published by Springer Nature as a book chapter', 'Forthcoming', None),
        ('A Deep Learning Framework for Multiobjective Optimization of Anti-Tetrachiral Auxetic Metamaterials', ME,
         'MSML 2025, Naples, Italy · 4–8 August 2025. Also submitted to <em>Journal of Mechanical Design</em>', 'Presented', None),
        ('Physics-Informed Neural Network for Modelling Glucose-Insulin Dynamics for Type 1 Diabetes', ME,
         'AICOMAS 2025, Paris, France · 17–21 February 2025', 'Presented', None),
    ]), 'sec-conf') \
    + section('Patents', pubs([
        ('System and Method for Controlling Artificial Intelligence Agents in Edge Devices Using Run Allowance Counter', ME,
         'Application No. 202641030691 · Published in Journal No. 13/2026', 'Published', None),
        ('Pseudo-Artificial Pancreas: A Low-Cost AI-Based Insulin Dosage Recommendation System for Type 1 Diabetes', ME,
         '', 'In preparation', None),
    ]))

# ───────────────────────── PROJECTS ─────────────────────────
projects_data = [
    ('Jupiter Chatbot',
     'Context-aware AI assistant for fintech queries, answering from Jupiter.Money’s official content. Streamlit UI with conversation memory and brand-aligned prompt engineering. Aug 2025.',
     ['LangChain', 'FAISS', 'llama-4-maverick', 'Streamlit'], ('Live app', 'https://jupiterchatbot.streamlit.app/')),
    ('Breast Cancer Prediction Web App',
     'Streamlit app classifying breast cancer with logistic regression at 97% accuracy, with radar-chart visualisation and modular deployment from a serialised model and scaler. Jul–Sep 2025.',
     ['Python', 'scikit-learn', 'Streamlit'], ('Live app', 'https://breastcancerpredictapp.streamlit.app/')),
    ('Semi-Autonomous Water Cleaning Robot',
     'Final-year capstone: designed and fabricated a river-cleaning robot with an ESP32 and BTS7960 control system; CAD modelling and Ansys simulations to optimise flow around the collector. Jan–Nov 2024.',
     ['ESP32', 'Ansys', 'CAD'], ('Project site', 'https://sites.google.com/thapar.edu/rc-water-cleaning-robot/home')),
    ('FNO: Flow in Porous Media',
     'Fourier Neural Operator, PINO and DeepONet compared for porous-media flow at Polytechnique Montréal; FNO reached 89% accuracy.',
     ['PyTorch', 'FNO', 'DeepONet'], ('MITACS 2024', None)),
    ('Apple Stock Prediction with GPR',
     'Gaussian-process time-series model forecasting stock prices with uncertainty quantification, feature engineering and hyperparameter tuning, the same maths as Fig. 6. Jan–May 2022.',
     ['GPR', 'scikit-learn', 'Pandas'], ('GitHub', 'https://github.com/vsingh10/Apple-Stock-Pred-via-GPR')),
    ('Glucose-Insulin PINN',
     'Physics-informed network modelling Type 1 diabetes glucose dynamics, presented at AICOMAS 2025, the basis for the Pseudo-Artificial Pancreas patent in preparation.',
     ['PINN', 'PyTorch', 'Healthcare'], ('AICOMAS 2025', None)),
]
# Project images, by title: (file in assets/projects/, alt text, fit). 'contain' keeps wide figures uncropped.
project_media = {
    'Jupiter Chatbot': ('jupiter-chatbot.png', 'Jupiter Chatbot answering a user’s greeting in its Streamlit chat interface', 'cover'),
    'Breast Cancer Prediction Web App': ('breast-cancer-app.png', 'Breast Cancer Predictor app showing a radar chart of tumour features and a benign prediction at 58% probability', 'cover'),
    'Semi-Autonomous Water Cleaning Robot': ('water-cleaning-robot.jpg', 'CAD model of the twin-hull water cleaning robot with collector and two propellers', 'cover'),
    'FNO: Flow in Porous Media': ('fno-porous-media.gif', 'Animated Fourier Neural Operator prediction, ground truth and absolute error for flow in porous media', 'contain'),
    'Apple Stock Prediction with GPR': ('apple-stock-gpr.png', 'Apple stock price from 2010 to 2021 used to train the Gaussian process model', 'contain'),
}
cards = []
for i, (t, d, tg, (ltext, href)) in enumerate(projects_data, 1):
    link = f'<a class="card-link" href="{href}" {EXT}>{ltext} ↗</a>' if href else f'<span class="card-link muted">{ltext}</span>'
    media = ''
    if t in project_media:
        src, alt, fit = project_media[t]
        media = f'''
          <figure class="card-media fit-{fit}"><img src="assets/projects/{src}" alt="{alt}" loading="lazy" decoding="async" /></figure>'''
    cards.append(f'''        <article class="card">{media}
          <div class="card-top"><span class="card-num">{i:02d}</span></div>
          <h3 class="card-title">{t}</h3>
          <p>{d}</p>
          {tags(tg)}
          {link}
        </article>''')


projects = head(6, 'Projects', 'Built and <em>actually shipped.</em>',
                'LLM apps, ML web apps, neural operators and a robot: the kind of code that touches real users or real physics.') \
    + f'''
    <section class="wrap cards project-cards">
{chr(10).join(cards)}
    </section>
'''

# ───────────────────────── ACHIEVEMENTS ─────────────────────────
ach = [
    ('19 Jan 2026', 'Meritorious Academic Performance Award', 'Indian Oil Corporation Limited (IOCL), for outstanding performance in B.E. Mechanical Engineering (overall 90%, CGPA 9.00); INR 6,000.'),
    ('19 Jun 2025', 'Merit Scholarship III · 2024–25', 'Thapar Institute: INR 1,51,000 for ranking in the top 10% of the Mechanical Engineering department.'),
    ('20 Jun 2024', 'Merit Scholarship III · 2023–24', 'Thapar Institute: INR 1,39,000 for ranking in the top 10% of the Mechanical Engineering department.'),
    ('14 Dec 2023', '3rd Rank, Mechanical Engineering · 2022–23', 'Thapar Institute: recognised for academic excellence; certificate and INR 2,000.'),
    ('15 Nov 2023', 'MITACS Globalink Research Fellowship', 'MITACS, Canada: fully funded research internship at École Polytechnique de Montréal (June–August 2024); grant valued at CAD 9,000.'),
]

achievements = head(7, 'Achievements', 'A handful of <em>well-earned milestones.</em>',
                    'Scholarships, fellowships, departmental ranks: markers along the way that keep the work honest.') \
    + section('Honours', '        <div class="entries">\n' + '\n'.join(f'''        <article class="entry">
          <p class="entry-meta">{m}</p>
          <div>
            <h3 class="entry-title">{t}</h3>
            <p>{d}</p>
          </div>
        </article>''' for m, t, d in ach) + '\n        </div>')

# ───────────────────────── CERTIFICATIONS ─────────────────────────
# Certificates: (name, issuer, date, image in assets/cert/web/ or None, verification url or None)
certs = [
    ('AI Engineer Core Track: LLM Engineering, RAG, QLoRA, Agents', 'Ligency &amp; Ed Donner · Udemy', 'Dec 2025',
     'llm-engineering.jpg', 'https://ude.my/UC-e8469fb3-fd82-46d0-a644-36d1dee6fa76'),
    ('Introduction to Julia', 'Julia Academy', 'Jul 2024', 'julia-intro.jpg', None),
    ('Neural Networks and Deep Learning', 'DeepLearning.AI · Coursera', 'Jan 2024',
     'neural-networks-deep-learning.jpg', 'https://coursera.org/verify/X24D36ZAR4L9'),
    ('Machine Learning', 'DeepLearning.AI · Coursera', 'Oct 2023',
     'machine-learning.jpg', 'https://coursera.org/verify/specialization/FY8UARXR7HAP'),
    ('Mathematics for Machine Learning', 'DeepLearning.AI · Coursera', 'Jul 2023',
     'math-for-ml.jpg', 'https://coursera.org/verify/specialization/6LFHANRJ34B9'),
    ('Introduction to Python', 'Coding Ninjas', 'Nov 2022',
     'python-intro.jpg', 'https://certificate.codingninjas.com/verify/07e3aa4bb5a94391'),
    ('Image Processing Onramp', 'MathWorks', 'Oct 2022', 'image-processing-onramp.jpg', None),
    ('MATLAB Fundamentals', 'MathWorks', 'Aug 2022', 'matlab-fundamentals.jpg', None),
    ('MATLAB Onramp', 'MathWorks', 'Jul 2022', 'matlab-onramp.jpg', None),
]


def cert_card(i, n, s, d, img, verify):
    if img:
        media = f'''
          <a class="card-media cert-media" href="assets/cert/web/{img}" {EXT} aria-label="View the {n} certificate"><img src="assets/cert/web/{img}" alt="{n} certificate from {s.split(' · ')[-1]}" loading="lazy" decoding="async" /></a>'''
    else:
        media = f'''
          <div class="card-media cert-media cert-blank" aria-hidden="true"><span class="mono">{s.split(' · ')[-1]}</span></div>'''
    links = []
    if img:
        links.append(f'<a class="card-link" href="assets/cert/web/{img}" {EXT}>View ↗</a>')
    if verify:
        links.append(f'<a class="card-link" href="{verify}" {EXT}>Verify ↗</a>')
    links_html = f'<div class="cert-links">{"".join(links)}</div>' if links else ''
    return f'''        <article class="card cert-card">{media}
          <div class="card-top"><span class="card-num">{i:02d}</span><span class="cert-date mono">{d}</span></div>
          <h3 class="card-title">{n}</h3>
          <p>{s}</p>
          {links_html}
        </article>'''


certifications = head(8, 'Credentials', 'Verified courses and <em>formal stamps.</em>',
                      'Courses that closed gaps, from MATLAB Onramp to LLM engineering.') \
    + f'''
    <section class="wrap cards project-cards cert-cards">
{chr(10).join(cert_card(i, *c) for i, c in enumerate(certs, 1))}
    </section>
'''

# ───────────────────────── CONTACT ─────────────────────────

contact = head(9, 'Contact', 'Channel is <em>open.</em>',
               'Drop a line about research collaborations, internships, or anything in the AI-for-science neighbourhood.') \
    + section('Email', f'        <p><a class="email" href="mailto:{EMAIL}">{EMAIL}</a></p>') \
    + section('Elsewhere', f'''        <dl class="deflist">
          <div><dt>Based in</dt><dd>Dresden, Germany</dd></div>
          <div><dt>GitHub</dt><dd><a href="{GITHUB}" {EXT}>github.com/vsingh10</a></dd></div>
          <div><dt>LinkedIn</dt><dd><a href="{LINKEDIN}" {EXT}>linkedin.com/in/vishal-singh10</a></dd></div>
          <div><dt>Google Scholar</dt><dd><a href="{SCHOLAR}" {EXT}>Publication profile</a></dd></div>
          <div><dt>CV</dt><dd><a href="assets/Vishal_Resume.pdf" download>Download PDF</a></dd></div>
        </dl>''')

home = home + about + news_float
PAGES = {'home': home, 'education': education, 'experience': experience, 'research': research,
         'projects': projects, 'achievements': achievements, 'certifications': certifications, 'contact': contact}

if __name__ == '__main__':
    for k, f, _, _, _ in NAV:
        if '#' in f:
            continue
        (ROOT / f).write_text(page(k, PAGES[k]))
        print('wrote', f)
    # About now lives on the home page; keep old links working
    (ROOT / 'about.html').write_text('''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>About · Vishal Singh</title>
  <link rel="canonical" href="index.html#about" />
  <meta http-equiv="refresh" content="0; url=index.html#about" />
  <script>location.replace('index.html#about');</script>
</head>
<body><p>About has moved to the <a href="index.html#about">home page</a>.</p></body>
</html>
''')
    print('wrote about.html (redirect)')

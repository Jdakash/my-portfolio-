(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = one('#motion');
  const role = one('#role');
  const roles = [role.textContent, 'Firmware Developer', 'Web & Mobile Developer'];
  let currentRole = 0, timeout, reduced;
  const intro = one('h1');

  // All essential copy remains available without waiting for the animation.
  intro.replaceChildren(...Array.from(intro.textContent, (char, i) => {
    const span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    span.className = 'letter';
    span.style.setProperty('--i', i);
    span.textContent = char === ' ' ? '\u00a0' : char;
    return span;
  }));
  const belt = one('.tools');
  const repeat = belt.cloneNode(true);
  repeat.setAttribute('aria-hidden','true');
  repeat.removeAttribute('aria-label');
  belt.after(repeat);

  function rotateRole() {
    if (reduced) return;
    if (!document.hidden && one('#home').getBoundingClientRect().bottom > 0) {
      currentRole = (currentRole + 1) % roles.length;
      const word = roles[currentRole];
      let n = 0;
      const type = () => {
        role.textContent = word.slice(0, ++n);
        timeout = n < word.length ? setTimeout(type, 32) : setTimeout(rotateRole, currentRole === 0 ? 5500 : 3000);
      };
      type();
    } else {
      timeout = setTimeout(rotateRole, 2200);
    }
  }

  function motion(shouldReduce) {
    reduced = shouldReduce;
    root.classList.toggle('still', reduced);
    root.classList.toggle('animate', !reduced);
    const label = reduced ? 'Play animations' : 'Pause animations';
    motionButton.setAttribute('aria-label', label);
    motionButton.title = label;
    clearTimeout(timeout);
    role.textContent = roles[currentRole];
    if (!reduced) timeout = setTimeout(rotateRole, 5600);
  }
  let preference = null;
  try { preference = localStorage.getItem('portfolio-motion'); } catch {}
  motion(preference === null ? systemMotion.matches : preference === 'off');
  motionButton.addEventListener('click', () => {
    motion(!reduced);
    try { localStorage.setItem('portfolio-motion', reduced ? 'off' : 'on'); } catch {}
  });
  systemMotion.addEventListener('change', event => motion(event.matches));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const element = entry.target;
        if (!entry.isIntersecting) {
          // Re-arm when the section is below the viewport again.
          if (entry.boundingClientRect.top >= innerHeight - 37 || element.matches('.artboard')) {
            element.classList.replace('seen', 'waiting');
          }
          return;
        }
        element.classList.replace('waiting', 'seen');
        if (reduced || element.dataset.counted) return;
        element.dataset.counted = 'true';
        const counters = element.querySelectorAll('dd');
        counters.forEach(counter => {
          const goal = Number(counter.textContent);
          const start = performance.now();
          function count(now) {
            const progress = reduced ? 1 : Math.min(1, Math.max(0, (now - start) / 750));
            counter.textContent = String(Math.round(goal * progress));
            if (progress < 1) requestAnimationFrame(count);
          }
          requestAnimationFrame(count);
        });
      });
    }, { threshold:0, rootMargin:'0px 0px -36px 0px' });
    all('[data-reveal], .artboard, .stack-row, .footer-row').forEach(el => {
      el.classList.add('waiting');
      observer.observe(el);
    });
  }

  const modeButton = one('#mode');
  function applyMode(dark) {
    root.dataset.mode = dark ? 'dark' : 'light';
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    modeButton.setAttribute('aria-label',label);
    modeButton.title = label;
    one('meta[name="theme-color"]').content = dark ? '#110e1a' : '#ffffff';
  }
  applyMode(root.dataset.mode === 'dark');
  modeButton.addEventListener('click', () => {
    applyMode(root.dataset.mode !== 'dark');
    try { localStorage.setItem('jd-mode',root.dataset.mode); } catch {}
  });

  const menu = one('.menu');
  const nav = one('nav');
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('header')) toggleMenu(false);
  });
  const links = all('nav a, .resume-link');
  const sections = links.map(link => one(link.hash)).sort((a,b) => a.offsetTop - b.offsetTop);
  let previous;
  const progress = one('.progress');
  function scrollState() {
    const y = window.scrollY;
    const max = root.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + Math.max(0, Math.min(y / (max || 1), 1)) + ')';
    const active = y >= max - 3 ? 'contact' :
      sections.filter(section => section.getBoundingClientRect().top < Math.min(innerHeight * .39, 300)).pop()?.id || 'home';
    if (active === previous) return;
    links.forEach(link => {
      if (link.hash === '#' + active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    previous = active;
  }
  addEventListener('scroll', scrollState, {passive:true});
  addEventListener('resize', scrollState);
  scrollState();
  // Gentle depth that follows a mouse without moving the portrait or the text.
  one('.hero').addEventListener('pointermove', event => {
    if (reduced || event.pointerType !== 'mouse') return;
    const dx = (event.clientX / innerWidth - .5) * 13;
    const dy = (event.clientY / innerHeight - .5) * 12;
    all('.chip').forEach((chip,index) => {
      const direction = index ? -1 : 1;
      chip.style.translate = (dx * direction) + 'px ' + (dy * direction) + 'px';
    });
  });

  all('.filter button').forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      all('.filter button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      all('.projects article').forEach(card => {
        card.hidden = filter !== 'all' && card.dataset.type !== filter;
      });
      scrollState();
    });
  });
  let copiedTimer;
  one('.copy').addEventListener('click', async () => {
    const address = one('.contacts a');
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      one('.copied').textContent = 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      one('.copied').textContent = 'Select Copy to save the email';
    }
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => one('.copied').textContent = '', 2400);
  });

  one('#intern-bms').addEventListener('click', () => one('[data-project=battery]').click());
  const modal = one('#project-dialog');
  const sample = one('#sample');
  const projects = {
    battery: {
      copy: [
        'At Pulze Batteries in Coimbatore, I wrote Embedded C firmware for a 3.2-inch TFT touchscreen driven by an STM32F103. The display receives battery data over UART.',
        'The firmware checks for changes every 100 ms and redraws only the fields that changed. Operators can swipe through cell readings and review up to 50 alarms.'
      ],
      label:'Pulze BMS · firmware screens', render: bms
    },
    water: {
      copy: [
        'I connected an analog water level sensor to the ADC on GPIO34 of an ESP32. My breadboard circuit included a buzzer, two LEDs, and two 220 Ω current-limiting resistors.',
        'The firmware turns on the green LED at a safe level. When the water crosses the threshold, it switches to the red LED and sounds the buzzer. I documented the wiring and test results in a project report.'
      ],
      label:'Alert simulation', render: () => meter('water')
    },
    travel: {
      copy: [
        'I built a responsive travel website with HTML, CSS, JavaScript, and Bootstrap. Travelers could filter packages before registering and booking a trip.',
        'I used MySQL to store packages, registrations, and bookings, and added JavaScript validation to catch incomplete forms.'
      ],
      label:'Sample package filter', render: trips
    },
    quiz: {
      copy: [
        'At a hackathon, my team built an interactive quiz platform in HTML, CSS, and JavaScript. We worked in short development and testing cycles.',
        'The platform awarded badges and tracked scores on timed assessments. A profile dashboard showed completed quizzes, pass or fail results, and achievements.'
      ],
      label:'Sample quiz', render: quiz
    }
  };
  function bms() {
    const company = document.createElement('a');
    company.href = 'https://www.pulzebatteries.com/';
    company.className = 'org';
    company.target = '_blank';
    company.rel = 'noopener noreferrer';
    company.textContent = 'Pulze Batteries · Coimbatore';
    one('#detail-copy').append(company);
    sample.innerHTML = '<div class="tft"></div><div class="pages"></div><small>Tap the screen controls to explore the firmware. Readings and time are simulated. Settings only affect this preview.</small>';
    const screen = one('.tft'), pages = one('.pages');
    let page = 0, offset = 0, flags = 1;
    function button(parent,label,action,rect) {
      const b = document.createElement('button');
      b.type = 'button';
      if (rect) {
        b.setAttribute('aria-label', label);
        b.title = label;
        const [x,y,w,h] = rect;
        b.style.cssText = 'left:'+x/4.8+'%;top:'+y/3.2+'%;width:'+w/4.8+'%;height:'+h/3.2+'%';
      } else b.textContent = label;
      b.onclick = () => {action();draw();};
      parent.append(b);
      return b;
    }
    function draw(){
      const names = ['Home','Cell voltages','Temperatures','Alarms','Settings'];
      const img = document.createElement('img');
      img.src = 'assets/bms/p'+page+((page===0||page===4)?flags:0)+'-'+offset+'.png';
      img.alt = 'Pulze BMS '+names[page]+'. 28 cells, 94.640 V, 100% charge, 30 °C, no active alarms.';
      screen.replaceChildren(img);
      pages.replaceChildren();
      const change = n => () => {page=n;offset=0;};
      [0,1,3,4].forEach((n,i)=>button(screen,names[n],change(n),[120*i,286,120,34]));
      if(page===1||page===2) [1,2].forEach(n=>button(screen,names[n],change(n),[300+(n-1)*88,36,80,29]));
      if(page===0||page===4){
        [2,1].forEach((mask,i)=>button(screen,(i?'Discharge':'Charge')+((flags&mask)?' on':' off'),()=>{flags^=mask;},page?[12,136+58*i,456,54]:[12+65*i,256,65,28]));
        if(!page)button(screen,'View alarms',change(3),[154,250,314,34]);
      } else {
        const last = page===3?9:1;
        button(pages,'Previous',()=>offset--).disabled=offset===0;
        pages.append((offset+1)+' / '+(last+1));
        button(pages,'Next',()=>offset++).disabled=offset===last;
        let start;
        img.ontouchstart=e=>start=e.touches[0].clientY;
        img.ontouchend=e=>{
          const dy=start-e.changedTouches[0].clientY;
          if(Math.abs(dy)>25){offset=Math.max(0,Math.min(last,offset+Math.sign(dy)));draw();}
        };
      }
    }
    draw();
  }

  function meter(project) {
    const battery = project === 'battery';
    sample.innerHTML = '<label for="reading">' + (battery ? 'Battery charge' : 'Water level') +
      '<output for="reading"></output></label><input id="reading" type="range" min="0" max="100" value="' + (battery ? 78 : 62) +
      '"><div class="sim-output" aria-live="polite"></div><small>' +
      (battery ? 'Drag the slider to change the simulated charge reading.' : 'This silent demo uses a sample alert threshold of 75%.') + '</small>';
    const input = one('#reading');
    const screen = one('.sim-output');
    function update() {
      const value = Number(input.value);
      const alert = battery ? value < 20 : value > 75;
      one('#sample output').textContent = value + '%';
      input.setAttribute('aria-valuetext', value + ' percent');
      screen.classList.toggle('alert',alert);
      if (battery) {
        screen.innerHTML = '<div class="meter"><div style="width:' + value + '%"></div></div><strong>' +
          (value === 100 ? 'Full' : value === 0 ? 'Empty' : alert ? 'Low charge' : 'Charged') + '</strong>';
      } else {
        screen.innerHTML = alert ? '<strong>● Red LED</strong><span>Buzzer on</span>' : '<strong>● Green LED</strong><span>Buzzer off</span>';
      }
    }
    input.addEventListener('input',update);
    update();
  }
  function trips() {
    const routes = [['Kodaikanal',2],['Munnar',3],['Ooty',4],['Wayanad',5]];
    sample.innerHTML = '<label for="days">Maximum trip length <output for="days"></output></label><input id="days" type="range" min="2" max="5" value="4"><div id="trips" aria-live="polite"></div><small>Try the duration filter with these example trips.</small>';
    function update() {
      const max = Number(one('#days').value);
      one('#sample output').textContent = max + ' days';
      one('#trips').innerHTML = routes.filter(([, days]) => days <= max)
        .map(([name,days]) => '<div class="trip">' + name + '<span>' + days + ' days</span></div>').join('');
    }
    one('#days').addEventListener('input',update);
    update();
  }
  function quiz() {
    const questions = [
      ['Which component converts an analog sensor voltage into a digital reading?', ['LCD','ADC','LED','Buzzer'], 1],
      ['Which microcontroller did I use for the battery display?', ['ESP32','Arduino Uno','STM32','PIC16'], 2],
      ['Which language did I use for the water level firmware?', ['Embedded C','Dart','Python','JavaScript'], 0]
    ];
    let score = 0, i = 0;
    function show() {
      const [text,choices,key] = questions[i];
      sample.innerHTML = '<b>' + (i+1) + ' / 3 · ' + text + '</b><div class="answers"></div><div class="feedback" role="status"></div><button type="button" hidden class="next">Next question</button>';
      const next = one('.next');
      choices.forEach((choice,index) => {
        const button = document.createElement('button');
        button.textContent = choice;
        button.addEventListener('click', () => {
          const correct = index === key;
          if (correct) score++;
          else button.classList.add('wrong');
          const buttons = all('.answers button');
          buttons[key].classList.add('right');
          buttons.forEach(b => b.disabled = true);
          const last = i === questions.length - 1;
          one('.feedback').textContent = (correct ? 'Correct!' : 'The answer is ' + choices[key] + '.') +
            (last ? ' Final score: ' + score + ' / 3' : ' Score: ' + score + ' / ' + (i+1));
          next.textContent = last ? 'Try again' : 'Next question';
          next.hidden = false;
          next.focus({preventScroll:true});
        });
        one('.answers').append(button);
      });
      next.addEventListener('click', () => {
        i++;
        if (i === questions.length) quiz();
        else show();
        one('.answers button').focus({preventScroll:true});
      });
    }
    show();
  }

  all('.details').forEach(button => button.addEventListener('click', () => {
    const project = projects[button.dataset.project];
    const card = button.closest('article');
    one('#detail-title').textContent = card.querySelector('h3').textContent;
    one('#detail-type').textContent = card.querySelector('.category').textContent;
    one('#detail-copy').replaceChildren(...project.copy.map(text => {
      const para = document.createElement('p');
      para.textContent = text;
      return para;
    }));
    one('.demo-label').textContent = project.label;
    project.render();
    modal.showModal();
    modal.scrollTop = 0;
  }));
  one('.close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.close();
  });
})();

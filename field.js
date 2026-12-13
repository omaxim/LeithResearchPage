// Background field for the top of the page, drawn from real data: the estimated energy use per
// square metre of Czech buildings, by municipality, from the map delivered to the Czech Ministry
// of Finance (img/work/epc-map.jpg). Each character in GRID is one cell of that map sampled on a
// 108 x 62 grid: "0" is the lowest estimated use (green on the map), "z" the highest (red), "." is
// outside the country. The field shows it as a landscape of short dashes: height is energy use,
// the camera slowly orbits and follows the pointer, and every dash points at the (smoothed)
// pointer. Canvas 2D, no libraries. Static under prefers-reduced-motion, paused when offscreen.
(function () {
const GRID = [
  "..................................nonn......................................................................",
  "..................................lnnlm......ttpn...........................................................",
  "...................................okjk.......pomk..........................................................",
  ".................................bhrpkfj.....tonll.66.......................................................",
  "...............................6gwvvte8f...qpnljpss666......................................................",
  "...............................rrqrurnprqqrooj10jn746.......................................................",
  "............................tsmpsrsmoqpqorssnhgfhed7k.......................................................",
  ".......................9....rqonqsrnnnqsnpqmlghnpdkdd500....................................................",
  ".......................qwtrsqvtqqqoquoqqqqvsml1gqcikmc00873.................................................",
  "......................mnttstrvwvrpnvwtqrrspkptqqhjmomb9ccbbop...............................................",
  ".................88lm.nurruwqtvsqpsvtvpqohddpqmmojnmkedcftekp.srspts........................................",
  "................7jrqpowysxvwuuvrpnowsvtuvmehrqgokanppfefsxknnrsqrrsr........................................",
  "........79.......qrvsrwvuxyxsstnmhkvuvwuutnlr6jotstoonpqrtjmnotsqunp........................................",
  "......7.7788...utstwtotrssxxtrunkllptuwvvutra4qptvuoportrpmiotpqorp.........................................",
  "....8776778677rutrrpmpnutuvvvvuroonprsuvvsokaafhnsqqqomqtonpqtrkh.866.......................................",
  "...6667cenm000dsvssemruruwtwxxqrpoknprqtwuonk3fcuvossqqquphoplddi.........9qm...............................",
  "....66qpmmj88ampsttsmotsuwtvuvsopnosfpmqtsspc0cuttqmnmnproggjf03in..6.....7.mnpt............................",
  "....8xwrrrsphlnqsstuuwuuyyutssroqpqqcnhmppjj4imtqrrqqpooorejkjb9imi.76......lmnrl...........................",
  "pp..xxxvtttqomsssqmrtvvvwxwwvssoqqooh0mpg9lnggmsmsstqlpne5b798bijea8077......hhgiid.....m...................",
  "7q..ouwvrwtqjvusssttuvxvxxwvxtrqqoonekie6de6iolnnoqqnig9103000omjgd7007..7787e89ifkmrsrmn...................",
  ".uv.niusmtqrrwvtssstvxxxvxwtvtrroqtm6074fni5fqpnqoprjhg5003429kmlmh6c8...77ae100aglnrrpmm...................",
  ".urmmisstrprlsuvtruxxyyxxwrttqsplr0f80067rknnonekpqrnkj000228nqpkondeb...50dc509bgnppnoh....................",
  "8qohcjrtwuwwmuvwxtyyxxxwqrsnffooc300000007emqmebkqrnmsma00000lqmooqqlgk..90efm74cttutnl.....................",
  "..pmppruspoqttvwxxyxyyxvtstq07pd63000000008dknkfhpmnss3a70000cssportckpooo8hpp005rtvvqmi....................",
  "...pqrgpt0ktvuwxxywvwvxwttvwvout2000000000dhcnkeelkhqp5clh200fmqronobkopj67opqi08luvwtkig...................",
  "....ruopvrruvwwxwxvwstvstvvxxwww40000000001gkpqnokdhqokdjki300nrrmd0ffffc6mpqnp6jkvqvueeb...................",
  "...89vljnvtvuwxxxvvxssvtwwvvvsrse570000000dfmnqpfefdmqm4269bdmrqqnd17cdgppomtiqtmnqmnrqrkck.0000............",
  "...678ifkvuvwwwwxvvvvuwvwvwlmh1skkgd10000apkromiohi8ekrkr8e8hmsspn9j7blnssomplovvttsspqkgdhl63000...........",
  ".......outtvwxxxwqrtstuttuoorlmkiafksrge5mkpspmntnod8nvvqhh9norsmmnllpnmtwxvvwvvxtuuvuroi10fc0160bn00b......",
  "......lrsrkuwxwrpqnpoprtutonnmlkmmftwuoqjomqutpturkh9puuwullqpuxsjmhrvqstwurstpntspvvvvtqkac9b0mnndqvy......",
  "......jnrpnnrvuvxxigiqtrtoqnokighnhrxqdhgfbltuvuspnfnfstwvmgoqvvsmmluvurquttpnfofpnwxyxuonc77a0monkost......",
  "...69ilhpptsutvywugikoojqpoqomnlghirronhfaamswvusunlgkrsvsmjnqtulmrsvvsrpvrprkwvaooswxywqliklh0dnm3kfir.....",
  "....bjjlqtuuqstsrmbllbrstroqljjhmkrvwvplijmmmpvwxuojmjoqrnfvsprtuvtstutrussqoqvi8nnrxxwwplppmf907c000hp.....",
  "......nnstvurqkrshiljipnquqqmppopruvsopjglolkpotuplhikbmqo9phakstvutsturtvtnorsi50enwwwwrmnpa74000h0098f....",
  "......qoruxwsssuvsllnfttrvvrloqpqvuonmroqprqmiorvspnjcdhejegeflouvuxwxwxutrqropa003rwwwwrnpnb10659308nif07..",
  ".......sstuvtwtrvsrmoisrtvupmopqvusqopnqqqspiknqutqqpechnjjbbcinquuwxxuxvtpqpfb30007vvtuqerfjg3g8001booc20..",
  ".......vuuqwwwrpsturoqsuwvrrrstuxwrmqmmprrrpidqpssptokakog9acairstvtrsutttqppkf00000lsvuuen69da20028emlh03..",
  "........vrntvxssqusstusvvsttttrvutsqssprqrqqrinpsuuvnl6db5ecffjqusuropttnkuusi60000brmwolfgee28882099lnl5c..",
  "........ustsrrqprsqqqsuuwuvtrutrvtrrsrprirpuuqoqqvuvrncd65belmptvuwsognvuopwtl6150cnphlkglmfg08da2056.......",
  ".........trsuspsvqqrqstvwvuprsqrwvuuqooronnsuqprurtuoldgchoimqssxxvuod6msqrvwn71c81nogbnmfiehg4ccfetw.......",
  "..........tusmtttrpqrpqwuuuqqrprvvwqpoupppirqrsoruwvppdcbmrjqoorvxulmf5jmowvwuj6dh6hepfttkjfpsj9dlqxw7..77.7",
  "..........gilmrqtrqjnsqsqrsppsspupvmounhknqsonrurvuwolegcnntopqqtsqe007qpklvwvnmhlnnlmjqvm2bpqrqurqo87878887",
  "..............svwvullqrrrqtuppnnomsssvtpismtvtsttsvuqpmggtqsqqpiilao671n7hosupllpjkkqnkkeefkonptsup767777777",
  "..............xxxxummoqssuutstvunrustosspqnvvwuttussqplgjvuroorm8ajo946b02jmrtdjnmfgpj0779nmmmssj67.87878.78",
  "...............smronkmspqttrssusprspspsrssusrtsuvvutpmltrrqrqqnnifb29adb365gooqqillljm6bagnpnuts777.......8.",
  "................lfnprrsttrutrssrqqprspnmpporqpouxtttqrstrqnpommmjq958accb0000mtrsonj3nbb8foqnnqp888.........",
  "..............679dkoqs9rvuxvrstrprkpq3ehourrpooxwvturstrrrrknhkossq8846b80007borqlml3e5bjifqomt78...........",
  ".............67676eoogbaltwvtstrqruqc5llmttxtqqvwwstqrttqqpppmmpotokca2200030lrsqgj990binjqqops68...........",
  "..............78767ko207pssvsstsvrqn45llnpsrtsosutssqosrrnmqvpopsrmj810000010omqrlc380aenqspoqp88...........",
  "...............76.6720004qsrotprwqnf20ilnrrrrtrtuusuvsurpqmqtvsrsqlh00a000702kjlopd339bf0oomnq8.............",
  "..................76000006rqorrsupm2696hrrrsuu..vwtvxvtstsnqrrspspje50000353b01hdbke58960rsq.7..............",
  "..................6670402oqrqgrslffb383buruwwt.......vuvwxxvsonptif60005046982256bgoeflganr.................",
  ".....................77679grrsutmeb63olpssvwwq........wvwxvroooqjll40681000corsu8ligeinkce76................",
  ".......................87737pxxxvpbh9lpsrpuwur..........sssoknmgeckc8c144408haww.eusqopd8.7.................",
  "........................66485svxxhijmilustwvwn..............lkolkhhadlfej85669r...tw.s......................",
  "..........................9eeqsuuoqnmmlqppwwx................lhimrqn....s8gk5l..............................",
  ".............................rswuuuonijpnl.........................p.....7fk4...............................",
  ".............................fvsptvqsrinpk8.................................3...............................",
  "..............................mmnprqrrnmqa6.................................3...............................",
  "...............................mpxtpr.rqqa7.................................................................",
  "..................................sp....e...................................................................",
  "........................................77.................................................................."
];

function rgb(el, v) {
  const p = document.createElement("span");
  p.style.color = "var(" + v + ")"; p.style.display = "none"; el.append(p);
  const m = getComputedStyle(p).color.match(/[\d.]+/g) || ["0", "0", "0"];
  p.remove();
  return [+m[0], +m[1], +m[2]];
}

function field(canvas) {
  const ctx = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const R = GRID.length, C = GRID[0].length;
  // decode, then smooth a little so the landscape undulates instead of flickering
  const raw = GRID.map(s => [...s].map(ch => ch === "." ? NaN : parseInt(ch, 36) / 35));
  const cells = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (Number.isNaN(raw[r][c])) continue;
    let s = 0, k = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const v = (raw[r + dr] || [])[c + dc];
      if (v !== undefined && !Number.isNaN(v)) { const wt = dr || dc ? 1 : 2; s += v * wt; k += wt; }
    }
    cells.push({ r, c, v: s / k });
  }
  // north is far away, east to the right; same proportions as the map
  const D = 3 * (R - 1) / (C - 1);
  for (const p of cells) {
    p.x = (p.c / (C - 1)) * 3 - 1.5;
    p.z = ((R - 1 - p.r) / (R - 1) - 0.5) * D;
  }

  const LEVELS = 10;
  const buckets = Array.from({ length: LEVELS * 2 }, () => []);
  let ink = rgb(canvas, "--ink"), acc = rgb(canvas, "--wine"), w = 0, h = 0, dpr = 1;
  let sx = -9999, sy = -9999, mx = -9999, my = -9999, push = 0, lastMove = 0;
  let yawT = 0, pitchT = 0, yaw = -0.12, pitch = 0.82, raf = 0, visible = true;
  const t0 = performance.now();

  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ink = rgb(canvas, "--ink"); acc = rgb(canvas, "--wine");
  };

  const draw = now => {
    const t = (now - t0) / 1000, still = calm.matches;
    const narrow = w < 760;
    const baseYaw = still ? -0.12 : -0.12 + 0.12 * Math.sin(t * 0.09);
    const basePitch = still ? 0.82 : 0.82 + 0.06 * Math.sin(t * 0.07 + 1);
    yaw += (baseYaw + yawT - yaw) * 0.05;
    pitch += (basePitch + pitchT - pitch) * 0.05;
    const cy = Math.cos(yaw), sy0 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    push += ((!still && now - lastMove < 1800 ? 1 : 0) - push) * 0.06;
    if (mx > -9000) { if (sx < -9000) { sx = mx; sy = my; } sx += (mx - sx) * 0.12; sy += (my - sy) * 0.12; }
    const fov = 3.2;
    const scale = narrow ? w * 0.84 : Math.min(w * 0.45, h * 1.2);
    const ox = narrow ? w * 0.5 : w * 0.76, oy = narrow ? h * 0.71 : h * 0.5;
    const R0 = Math.max(110, Math.min(w, h) * 0.3), lens = R0 * 0.22 * push;
    const proj = (x, y, z) => {
      const x1 = x * cy - z * sy0, z1 = x * sy0 + z * cy;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp + fov;
      return [ox + (x1 / z2) * scale, oy + (y2 / z2) * scale, z2];
    };
    ctx.clearRect(0, 0, w, h);
    for (const b of buckets) b.length = 0;
    const amp = narrow ? 0.7 : 1;
    for (const p of cells) {
      // the mapped value, breathing slowly, with a gentle swell running west to east
      const hh = still ? p.v : p.v * (1 + 0.16 * Math.sin(t * 0.5 + p.c * 0.11 + p.r * 0.17)) + 0.05 * Math.sin(p.c * 0.12 - t * 0.6);
      const y0 = -hh * 0.5;
      let [px, py, z2] = proj(p.x, y0, p.z);
      if (z2 <= 0.2) continue;
      let dx = sx - px, dy = sy - py, d = Math.sqrt(dx * dx + dy * dy) || 1, k = 0;
      if (lens > 0.5 && d < R0) {
        const q = 1 - d / R0; k = q * q * (3 - 2 * q);
        px -= (dx / d) * lens * k; py -= (dy / d) * lens * k + lens * 0.35 * k;
        dx = sx - px; dy = sy - py; d = Math.sqrt(dx * dx + dy * dy) || 1;
      }
      if (px < -6 || px > w + 6 || py < -6 || py > h + 6) continue;
      let ux, uy;
      if (sx > -9000) { ux = dx / d; uy = dy / d; }
      else {
        // no pointer (touch, or before the first move): point along the map's east-west axis
        const e = proj(p.x + 0.02, y0, p.z), ex = e[0] - px, ey = e[1] - py, el = Math.sqrt(ex * ex + ey * ey) || 1;
        ux = ex / el; uy = ey / el;
      }
      const depth = Math.min(1, Math.max(0, (z2 - fov + 1.2) / 2.4));
      const len = (3.4 - depth * 1.6) * (0.8 + hh * 0.8);
      const a = (0.1 + (1 - depth) * 0.32 + hh * 0.22) * amp;
      const q = Math.min(LEVELS - 1, Math.round(Math.min(1, a) * (LEVELS - 1)));
      buckets[(k > 0.8 ? LEVELS : 0) + q].push(px - ux * len * 0.5, py - uy * len * 0.5, px + ux * len * 0.5, py + uy * len * 0.5);
    }
    ctx.lineCap = "round";
    ctx.lineWidth = 1.3;
    for (let b = 0; b < buckets.length; b++) {
      const bk = buckets[b];
      if (!bk.length) continue;
      const col = b >= LEVELS ? acc : ink, al = ((b % LEVELS) + 0.5) / LEVELS;
      ctx.strokeStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + al.toFixed(3) + ")";
      ctx.beginPath();
      for (let i = 0; i < bk.length; i += 4) { ctx.moveTo(bk[i], bk[i + 1]); ctx.lineTo(bk[i + 2], bk[i + 3]); }
      ctx.stroke();
    }
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(draw);
    else raf = 0;
  };

  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    const r = canvas.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top; lastMove = performance.now();
    yawT = (mx / r.width - 0.5) * 0.3;
    pitchT = (Math.min(1.5, Math.max(-0.5, my / r.height)) - 0.5) * 0.1;
    kick();
  }, { passive: true });
  new ResizeObserver(() => { size(); kick(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  calm.addEventListener("change", kick);
  document.addEventListener("visibilitychange", kick);
  size();
  kick();
}

const el = document.getElementById("field");
if (el && el.getContext) field(el);
})();

/* GradeLoop — client-side GPA, grade, final-grade and test-score calculators plus a Pomodoro timer. No dependencies. */
(function () {
  "use strict";

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function num(v, d) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : d; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function setOut(root, key, text) { var el = $('[data-out="' + key + '"]', root); if (el) el.textContent = text; }

  var GRADE_POINTS = { "A+": 4.0, "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7, "C+": 2.3, "C": 2.0,
                       "C-": 1.7, "D+": 1.3, "D": 1.0, "D-": 0.7, "F": 0.0 };
  var BONUS = { regular: 0, honors: 0.5, ap: 1.0 };

  function letter(p) {
    if (p >= 97) return "A+"; if (p >= 93) return "A"; if (p >= 90) return "A-";
    if (p >= 87) return "B+"; if (p >= 83) return "B"; if (p >= 80) return "B-";
    if (p >= 77) return "C+"; if (p >= 73) return "C"; if (p >= 70) return "C-";
    if (p >= 67) return "D+"; if (p >= 63) return "D"; if (p >= 60) return "D-";
    return "F";
  }

  /* ---------------------------------------------------------------- GPA */
  var CREDITS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6];
  function options(list, selected, labels) {
    return list.map(function (v) {
      return '<option value="' + v + '"' + (String(v) === String(selected) ? " selected" : "") + ">" + (labels ? labels[v] : v) + "</option>";
    }).join("");
  }
  var GRADE_KEYS = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"];
  var TYPE_LABELS = { regular: "Regular", honors: "Honors (+0.5)", ap: "AP / IB (+1.0)" };
  function gpaRow(credits, grade, type) {
    return '<tr><td><input class="g-name" type="text" placeholder="e.g. Biology" aria-label="Course name"></td>' +
      '<td class="c-num"><select class="g-credits" aria-label="Credits">' + options(CREDITS, credits || 3) + "</select></td>" +
      '<td><select class="g-grade" aria-label="Grade">' + options(GRADE_KEYS, grade || "A") + "</select></td>" +
      '<td class="c-type"><select class="g-type" aria-label="Course type">' + options(["regular", "honors", "ap"], type || "regular", TYPE_LABELS) + "</select></td>" +
      '<td class="c-del"><button class="row-del" type="button" aria-label="Remove course">&times;</button></td></tr>';
  }
  function gpa(root) {
    var tbody = $('[data-rows="gpa"]', root);
    function update() {
      var uw = 0, w = 0, credits = 0, n = 0;
      $all("tr", tbody).forEach(function (tr) {
        var cr = num($(".g-credits", tr).value, 0), g = $(".g-grade", tr).value, tp = $(".g-type", tr).value;
        var gp = GRADE_POINTS[g]; if (gp === undefined) return;
        var bonus = BONUS[tp] || 0;
        uw += gp * cr;
        w += Math.min(5.0, gp + bonus) * cr;
        credits += cr; n += 1;
      });
      setOut(root, "gpa", credits > 0 ? (uw / credits).toFixed(2) : "—");
      setOut(root, "gpaWeighted", credits > 0 ? (w / credits).toFixed(2) : "—");
      setOut(root, "credits", credits > 0 ? String(Math.round(credits * 10) / 10) : "—");
      setOut(root, "courses", String(n));
    }
    root.addEventListener("input", update);
    root.addEventListener("change", update);
    root.addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest && t.closest("[data-add='gpa']")) {
        tbody.insertAdjacentHTML("beforeend", gpaRow(3, "A", "regular"));
        update();
        var rows = $all("tr", tbody); var last = rows[rows.length - 1];
        var inp = last && $(".g-name", last); if (inp) inp.focus();
        return;
      }
      if (t.closest && t.closest(".row-del")) {
        var tr = t.closest("tr"); if (tr) tr.parentNode.removeChild(tr);
        update();
      }
    });
    update();
  }

  /* ---------------------------------------------------------------- weighted course grade */
  function avgRow(score, weight) {
    return '<tr><td><input class="a-name" type="text" placeholder="e.g. Homework" aria-label="Assignment name"></td>' +
      '<td class="c-num"><input class="a-score" type="number" inputmode="decimal" min="0" max="150" step="0.1" value="' + (score === undefined ? "" : score) + '" aria-label="Score percent"></td>' +
      '<td class="c-num"><input class="a-weight" type="number" inputmode="decimal" min="0" max="100" step="1" value="' + (weight === undefined ? 20 : weight) + '" aria-label="Weight percent"></td>' +
      '<td class="c-del"><button class="row-del" type="button" aria-label="Remove assignment">&times;</button></td></tr>';
  }
  function avgGrade(root) {
    var tbody = $('[data-rows="avg"]', root);
    function update() {
      var sum = 0, wsum = 0;
      $all("tr", tbody).forEach(function (tr) {
        var s = $(".a-score", tr).value, w = num($(".a-weight", tr).value, 0);
        if (String(s).trim() === "") return;
        var sc = num(s, NaN); if (!isFinite(sc) || w <= 0) return;
        sum += sc * w; wsum += w;
      });
      var p = wsum > 0 ? sum / wsum : null;
      setOut(root, "grade", p === null ? "—" : p.toFixed(2) + "%");
      setOut(root, "letter", p === null ? "—" : letter(p));
      setOut(root, "weightTotal", wsum > 0 ? (Math.round(wsum * 10) / 10) + "%" : "—");
    }
    root.addEventListener("input", update);
    root.addEventListener("change", update);
    root.addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest && t.closest("[data-add='avg']")) {
        tbody.insertAdjacentHTML("beforeend", avgRow("", 20));
        update();
        var rows = $all("tr", tbody); var last = rows[rows.length - 1];
        var inp = last && $(".a-name", last); if (inp) inp.focus();
        return;
      }
      if (t.closest && t.closest(".row-del")) {
        var tr = t.closest("tr"); if (tr) tr.parentNode.removeChild(tr);
        update();
      }
    });
    update();
  }

  /* ---------------------------------------------------------------- final grade needed */
  function finalGrade(root) {
    function update() {
      var cur = num($("#c-current", root).value, NaN), des = num($("#c-desired", root).value, NaN),
          w = num($("#c-weight", root).value, NaN);
      if (!isFinite(cur) || !isFinite(des) || !isFinite(w) || w <= 0 || w > 100) {
        setOut(root, "needed", "—");
        setOut(root, "verdict", "Enter your current grade, the grade you want, and a final weight between 1% and 100%.");
        return;
      }
      var wf = w / 100;
      var needed = (des - cur * (1 - wf)) / wf;
      if (needed > 100) {
        setOut(root, "needed", needed.toFixed(1) + "%");
        setOut(root, "verdict", "You would need " + needed.toFixed(1) + "% on the final — above 100%, so it is not reachable on the final alone unless extra credit is offered.");
      } else if (needed <= 0) {
        setOut(root, "needed", "0.0%");
        setOut(root, "verdict", "You have already locked in " + des + "% — even a 0 on the final keeps you there.");
      } else {
        setOut(root, "needed", needed.toFixed(1) + "%");
        setOut(root, "verdict", "Score at least " + needed.toFixed(1) + "% on the final to finish with " + des + "% in the course.");
      }
      setOut(root, "finalWeight", w + "%");
    }
    $all("input", root).forEach(function (el) { el.addEventListener("input", update); });
    update();
  }

  /* ---------------------------------------------------------------- test grade */
  function testGrade(root) {
    function update() {
      var total = clamp(Math.round(num($("#c-total", root).value, 50)), 1, 1000);
      var correct = clamp(Math.round(num($("#c-correct", root).value, 42)), 0, total);
      var p = correct / total * 100;
      setOut(root, "pct", p.toFixed(1) + "%");
      setOut(root, "letter", letter(p));
      setOut(root, "missed", String(total - correct));
    }
    $all("input", root).forEach(function (el) { el.addEventListener("input", update); });
    update();
  }

  /* ---------------------------------------------------------------- pomodoro timer */
  var MODES = { "25": { label: "Focus", note: "Focus session · 25 minutes", done: "Focus session complete — take a 5-minute break." },
                "5": { label: "Short break", note: "Short break · 5 minutes", done: "Break over — ready for the next focus session." },
                "15": { label: "Long break", note: "Long break · 15 minutes", done: "Long break over — ready for the next focus session." } };
  function pomodoro(root) {
    var total = 25 * 60, remaining = 25 * 60, running = false, endAt = 0, interval = null, mode = "25";
    var clock = $('[data-out="clock"]', root), modeEl = $('[data-out="timerMode"]', root),
        status = $('[data-out="timerStatus"]', root), toggle = $("#timer-toggle", root);
    function fmt(s) { var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r; }
    function render() { if (clock) clock.textContent = fmt(remaining); }
    function stop() { if (interval) { clearInterval(interval); interval = null; } running = false; if (toggle) toggle.textContent = "Start"; }
    function tick() {
      remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      render();
      if (remaining <= 0) {
        stop();
        var done = (MODES[mode] || MODES["25"]).done;
        if (status) status.textContent = done;
        remaining = total; render();
      }
    }
    function start() {
      if (running) return;
      running = true; endAt = Date.now() + remaining * 1000;
      if (toggle) toggle.textContent = "Pause";
      if (status) status.textContent = (MODES[mode] || MODES["25"]).label + " in progress…";
      interval = setInterval(tick, 250);
    }
    function setMode(m) {
      mode = MODES[m] ? m : "25";
      stop();
      total = parseInt(mode, 10) * 60; remaining = total;
      render();
      if (modeEl) modeEl.textContent = MODES[mode].note;
      if (status) status.textContent = "Ready. Press Start.";
      $all("[data-preset]", root).forEach(function (b) { b.className = "chipbtn" + (b.getAttribute("data-preset") === mode ? " active" : ""); });
    }
    if (toggle) toggle.addEventListener("click", function () { if (running) { stop(); if (status) status.textContent = "Paused. Press Start to continue."; } else start(); });
    var reset = $("#timer-reset", root);
    if (reset) reset.addEventListener("click", function () { setMode(mode); });
    $all("[data-preset]", root).forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-preset")); }); });
    setMode("25");
  }

  /* ---------------------------------------------------------------- cumulative GPA */
  function cumulativeGpa(root) {
    function none() {
      setOut(root, "cumGpa", "—"); setOut(root, "totalCredits", "—");
      setOut(root, "oldPoints", "—"); setOut(root, "newPoints", "—");
      setOut(root, "cumVerdict", "Enter your current GPA and credits, then this term's GPA and credits.");
    }
    function update() {
      var og = num($("#c-oldgpa", root).value, NaN), oc = num($("#c-oldcredits", root).value, NaN),
          ng = num($("#c-newgpa", root).value, NaN), nc = num($("#c-newcredits", root).value, NaN);
      var ok = isFinite(og) && isFinite(oc) && isFinite(ng) && isFinite(nc) &&
               oc >= 0 && nc >= 0 && (oc + nc) > 0 && og >= 0 && og <= 5 && ng >= 0 && ng <= 5;
      if (!ok) { none(); return; }
      var op = og * oc, np = ng * nc, cr = oc + nc, g = (op + np) / cr;
      setOut(root, "cumGpa", g.toFixed(2));
      setOut(root, "totalCredits", String(Math.round(cr * 10) / 10));
      setOut(root, "oldPoints", op.toFixed(1));
      setOut(root, "newPoints", np.toFixed(1));
      var verdict;
      if (oc <= 0) {
        verdict = "No prior credits yet, so your cumulative GPA is simply this term's GPA: " + g.toFixed(2) + ".";
      } else {
        var move = g - og;
        if (move > 0.004) verdict = "Your cumulative GPA rises by " + move.toFixed(2) + " to " + g.toFixed(2) + ".";
        else if (move < -0.004) verdict = "Your cumulative GPA falls by " + (-move).toFixed(2) + " to " + g.toFixed(2) + ".";
        else verdict = "Your cumulative GPA stays at " + g.toFixed(2) + ".";
      }
      setOut(root, "cumVerdict", verdict);
    }
    $all("input", root).forEach(function (el) { el.addEventListener("input", update); });
    update();
  }

  var TOOLS = { "gpa": gpa, "avg-grade": avgGrade, "final-grade": finalGrade, "test-grade": testGrade,
                "cumulative": cumulativeGpa, "pomodoro": pomodoro };
  $all("[data-tool]").forEach(function (root) {
    var fn = TOOLS[root.getAttribute("data-tool")];
    if (fn) { try { fn(root); } catch (e) { if (window.console) console.error("tool init failed", root.getAttribute("data-tool"), e); } }
  });
})();

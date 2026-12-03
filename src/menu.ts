  var RB_MENU_TABLE: Record<string, string> = {"black": "/assets/menu-table-black.webp", "burgundy": "/assets/menu-table-burgundy.webp", "rainbow": "/assets/menu-table-rainbow.webp", "rainbowblack": "/assets/menu-table-rainbowblack.webp"};
  // The game menu: our table in the player's last theme, seen from a seat (like sitting down at the real table).
  // The picture is only held while the menu is showing.
  (function () {
    var view = document.getElementById('mt-view'), tbl = document.getElementById('mt-table'), img = document.getElementById('mt-img') as HTMLImageElement;
    var RB_MENU_SCRIPT = {"black":{"x0":928.0,"x1":1469.0,"stops":[[0.0,"#b79d4d"],[0.125,"#b89e4c"],[0.25,"#bda24e"],[0.375,"#bea14d"],[0.5,"#bca250"],[0.625,"#c7ac55"],[0.75,"#cfb056"],[0.875,"#d0b055"],[1.0,"#ceb056"]]},"burgundy":{"x0":928.0,"x1":1469.0,"stops":[[0.0,"#b69e4c"],[0.125,"#b79f4c"],[0.25,"#bda24e"],[0.375,"#bda24e"],[0.5,"#bca14f"],[0.625,"#c9ac54"],[0.75,"#cdb156"],[0.875,"#cdb254"],[1.0,"#ceb156"]]},"rainbow":{"x0":928.0,"x1":1469.0,"stops":[[0.0,"#884137"],[0.125,"#897139"],[0.25,"#6c8f37"],[0.375,"#2e8f37"],[0.5,"#258d70"],[0.625,"#248a98"],[0.75,"#234f9b"],[0.875,"#31249c"],[1.0,"#68259c"]]},"rainbowblack":{"x0":928.0,"x1":1469.0,"stops":[[0.0,"#874139"],[0.125,"#897139"],[0.25,"#6e9038"],[0.375,"#2f8f38"],[0.5,"#258d6e"],[0.625,"#258a97"],[0.75,"#254f99"],[0.875,"#34249c"],[1.0,"#66279a"]]}};   // each theme's lettering colours, left to right
    var TILT = 32;   // degrees the felt leans away from you
    // the casino behind the table (top of a casino-floor photo, 1299 x 348): menu and multiplayer table view
    window.RB_ROOM_PHOTO = '/assets/casino-room.webp';
    var wrap = view.parentNode as HTMLElement;
    function theme() { var t = 'black'; try { t = localStorage.getItem('rb_theme') || t; } catch (e) {} return RB_MENU_TABLE[t] ? t : 'black'; }
    function fit() {
      if (!view.clientWidth) return;
      // the felt is wider than a phone: show the middle (both choices, the rainbow and the dealer's tray), let the sides run off
      // width: the middle of the felt fills the screen; then the table slides down until the dealer's tray sits under the
      // title, so a tall phone sees more of the near felt and a short one loses some of the rail
      var w = view.clientWidth, h = view.clientHeight, s = Math.min(w * 1.78, 1080) / 1080;
      tbl.style.transform = 'translateX(-50%) scale(' + s.toFixed(4) + ') rotateX(' + TILT + 'deg)';
      var top = tbl.getBoundingClientRect().top - view.getBoundingClientRect().top, want = Math.max(6, Math.round(h * 0.09));   // a strip of the casino shows above the table
      tbl.style.transform = 'translateX(-50%) translateY(' + Math.round(want - top) + 'px) scale(' + s.toFixed(4) + ') rotateX(' + TILT + 'deg)';
      // the casino photo fills the room above the table, its floor running just under the table's back edge
      var bot = view.offsetTop + want + 26, W2 = wrap.clientWidth, ph = bot, pw = ph * 1299 / 348;
      if (pw < W2) { pw = W2; ph = pw * 348 / 1299; }
      wrap.style.backgroundImage = 'linear-gradient(180deg,rgba(5,4,10,.72) 0%,rgba(5,4,10,.35) 45%,rgba(5,4,10,.1) 100%),url(' + window.RB_ROOM_PHOTO + ')';
      wrap.style.backgroundSize = '100% ' + bot + 'px,' + Math.round(pw) + 'px ' + Math.round(ph) + 'px';
      wrap.style.backgroundPosition = '0 0,50% ' + Math.round(bot - ph) + 'px';
      wrap.style.backgroundRepeat = 'no-repeat,no-repeat';
    }
    window.rbMenuTable = function (on) {
      if (on) {
        var t = theme(), g = document.getElementById('mt-scr-g'), c = RB_MENU_SCRIPT[t];
        img.src = RB_MENU_TABLE[t];
        g.setAttribute('x1', c.x0); g.setAttribute('x2', c.x1);
        g.innerHTML = c.stops.map(function (st) { return '<stop offset="' + st[0] + '" stop-color="' + st[1] + '"/>'; }).join('');
        fit();
      }
      else img.removeAttribute('src');
    };
    tbl.querySelectorAll('.mt-dia').forEach(function (d) { d.addEventListener('click', function () { document.getElementById(d.getAttribute('data-go')).click(); }); });
    window.addEventListener('resize', fit);
    // (the old picture menu is no longer shown at load: the game opens on the live table instead)
  })();

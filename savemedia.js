/* Save video & audio: builds a yt-dlp command from a link and a few choices. Nothing is downloaded here and
   nothing is sent anywhere: the page only writes text for you to paste into a terminal. */
(function () {
  const form = document.getElementById("sm");
  if (!form) return;
  const $ = id => document.getElementById(id);
  const url = $("sm-url"), site = $("sm-site"), cmd = $("sm-cmd"), why = $("sm-why"), inst = $("sm-inst"), instNote = $("sm-inst-note"), upd = $("sm-upd");
  const val = name => (form.querySelector(`input[name="${name}"]:checked`) || {}).value;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // a guess at the system, only to pick the right quotes and install line; you can change it
  const guess = /Win/i.test(navigator.platform) ? "win" : /Mac|iPhone|iPad/i.test(navigator.platform) ? "mac" : "linux";
  const osBox = form.querySelector(`input[name="sm-os"][value="${guess}"]`); if (osBox) osBox.checked = true;

  const SITES = [
    [/(^|\.)(youtube\.com|youtu\.be|music\.youtube\.com)$/, "YouTube", "yt"],
    [/(^|\.)(x\.com|twitter\.com)$/, "X (Twitter)", "x"],
    [/(^|\.)instagram\.com$/, "Instagram", "ig"],
    [/(^|\.)tiktok\.com$/, "TikTok", "tt"],
    [/(^|\.)soundcloud\.com$/, "SoundCloud", "sc"],
    [/(^|\.)vimeo\.com$/, "Vimeo", "vm"],
    [/(^|\.)bandcamp\.com$/, "Bandcamp", "bc"],
    [/(^|\.)odysee\.com$/, "Odysee", "od"],
    [/(^|\.)reddit\.com$/, "Reddit", "rd"],
  ];
  function parse(u) {
    try { const x = new URL(u.trim()); if (!/^https?:$/.test(x.protocol)) return null; return x; } catch (e) { return null; }
  }
  // quote for the shell you'll paste into: single quotes on macOS and Linux, double quotes on Windows
  const q = (s, os) => os === "win" ? '"' + s.replace(/"/g, '\\"') + '"' : "'" + s.replace(/'/g, "'\\''") + "'";

  function build() {
    const os = val("sm-os") || "linux", what = val("sm-what"), dir = val("sm-dir");
    const audio = what.startsWith("a-");
    const u = parse(url.value), host = u ? u.hostname.replace(/^www\.|^m\./, "") : "";
    const hit = u && SITES.find(([re]) => re.test(host));
    const isYT = hit && hit[2] === "yt", isList = !!(u && (u.searchParams.has("list") || /\/(playlist|sets|album)\b/.test(u.pathname)));

    // show only the extras that make sense for this link and this choice
    form.querySelectorAll("[data-for]").forEach(l => {
      const f = l.dataset.for, ok = f === "v" ? !audio : f === "yt" ? (!u || isYT) : f === "list" ? isList : true;
      l.hidden = !ok;
    });
    if (!u) site.textContent = url.value.trim() ? "That doesn't look like a link yet." : "";
    else if (hit) site.textContent = hit[1] + (hit[2] === "ig" ? ": posts from private accounts and some stories need your login (see the extras)." : hit[2] === "x" ? ": works for public posts. Private ones need your login." : hit[2] === "sc" || hit[2] === "bc" ? ": it's music, so 'only the sound' is probably what you want." : isList ? ", and it's a playlist." : ".");
    else site.textContent = host + ": not one I know by heart, but yt-dlp supports over a thousand sites. Try it.";

    const parts = [["yt-dlp", null]];
    const add = (flag, text) => parts.push([flag, text]);
    if (!audio) {
      const cap = what === "v-1080" ? "res:1080," : what === "v-720" ? "res:720," : "";
      if ($("sm-mp4").checked) { add(`-S ${q(cap + "ext:mp4:m4a", os)}`, "prefer MP4 video with AAC sound, so it plays on any phone, TV or editor" + (cap ? `, no bigger than ${cap.slice(4, -1)}p` : "")); add("--merge-output-format mp4", "glue video and sound together into one .mp4"); }
      else if (cap) add(`-S ${q(cap.slice(0, -1), os)}`, `the best quality up to ${cap.slice(4, -1)}p`);
    } else {
      add("-f bestaudio", "take only the sound track, in the best quality there is");
      if (what === "a-orig") add("-x", "keep the sound as it is: no conversion, no quality lost (usually .opus or .m4a)");
      if (what === "a-mp3") add("-x --audio-format mp3 --audio-quality 0", "convert to MP3 at the highest quality (VBR V0). Plays everywhere, loses a little");
      if (what === "a-m4a") add("-x --audio-format m4a", "convert to M4A (AAC), the format Apple Music and iPhones like best");
    }
    if ($("sm-meta").checked) add("--embed-metadata --embed-thumbnail" + (audio ? "" : " --embed-chapters"), "put the title, artist and cover picture" + (audio ? "" : " and chapters") + " inside the file");
    if (!audio && $("sm-subs").checked) add(`--write-subs --sub-langs ${q("en.*,cs.*", os)} --embed-subs`, "English and Czech subtitles, built into the video");
    if ($("sm-sb").checked && (!u || isYT)) add("--sponsorblock-remove sponsor,selfpromo", "cut out sponsor reads and self-promotion, using SponsorBlock's community data");
    if (isList) add($("sm-list").checked ? "--yes-playlist" : "--no-playlist", $("sm-list").checked ? "the whole playlist, numbered in order" : "only this one, not the playlist it's in");
    if ($("sm-cookie").checked) add(`--cookies-from-browser ${$("sm-browser").value}`, `use the login from ${$("sm-browser").value}, so it sees what you can see. The browser stays closed, the cookies stay on your computer`);
    add(`-P ${q(dir, os)}`, "save it to your " + dir.slice(2) + " folder");
    const tpl = isList && $("sm-list").checked ? "%(playlist_title)s/%(playlist_index)03d %(title)s.%(ext)s" : "%(title)s.%(ext)s";
    add(`-o ${q(tpl, os)}`, isList && $("sm-list").checked ? "a folder named after the playlist, files numbered 001, 002…" : "name the file after its title");
    add(u ? q(u.href, os) : q("PASTE-THE-LINK-HERE", os), null);

    const line = parts.filter(p => p[0]).map(p => p[0]);
    // long commands are easier to read on several lines; the line break character differs per shell
    const br = os === "win" ? " `\n  " : " \\\n  ";
    cmd.textContent = line.length > 4 ? line[0] + " " + line.slice(1).join(br) : line.join(" ");
    why.innerHTML = parts.filter(p => p[0] && p[1]).map(p => `<li><code>${esc(p[0].split(" ").slice(0, 2).join(" ").replace(/\s'.*$|\s".*$/, ""))}</code> ${esc(p[1])}</li>`).join("");

    const I = {
      mac: ["brew install yt-dlp ffmpeg", "Needs Homebrew (brew.sh) once. ", "brew upgrade yt-dlp"],
      linux: ["sudo apt install ffmpeg pipx   # Fedora: sudo dnf install ffmpeg pipx\npipx install yt-dlp", "pipx keeps yt-dlp up to date on its own schedule, the distro package is often too old. ", "pipx upgrade yt-dlp"],
      win: ["winget install yt-dlp.yt-dlp\nwinget install Gyan.FFmpeg", "Paste it into PowerShell or Windows Terminal. ", "winget upgrade yt-dlp.yt-dlp"],
    }[os];
    inst.textContent = I[0]; instNote.textContent = I[1] + "Same tools as Stacher7 uses underneath."; upd.textContent = I[2];
  }
  form.addEventListener("input", build);
  form.addEventListener("change", build);
  build();
})();

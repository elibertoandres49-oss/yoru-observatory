/* ============================================================================
   QISHの窝 · v10.3 persistent desk pet 梓
   Fixed bottom-left, outside #main-content, so it stays visible on every deck
   page. Click / tap cycles four chibi poses from the provided character sheet
   and shows a short line + floating hearts. Rotating poses and messages remain
   available under prefers-reduced-motion; decorative motion is disabled there.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.getElementById("desk-pet");
  var button = document.getElementById("desk-pet-btn");
  var art = document.getElementById("desk-pet-art");
  var bubble = document.getElementById("desk-pet-bubble");
  if (!root || !button || !art || !bubble) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var poses = [
    { name: "wave", src: "./assets/desk-pet/wave.webp", width: 220, height: 300, line: "你好呀，我是梓。今天也来窝里坐坐吧。" },
    { name: "cat", src: "./assets/desk-pet/cat.webp", width: 206, height: 259, line: "抱紧猫猫～呼噜呼噜，心情变好了。" },
    { name: "question", src: "./assets/desk-pet/question.webp", width: 217, height: 285, line: "唔……今天想看哪部番？" },
    { name: "sleep", src: "./assets/desk-pet/sleep.webp", width: 311, height: 191, line: "摸鱼五分钟，马上回来……" }
  ];
  var index = 0;
  var bubbleTimer = 0;
  var bounceTimer = 0;

  function speak(text) {
    bubble.textContent = text;
    bubble.classList.add("is-speaking");
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(function () {
      bubble.classList.remove("is-speaking");
    }, 3200);
  }

  function bounce() {
    root.classList.remove("is-bouncing");
    void art.offsetWidth;
    root.classList.add("is-bouncing");
    window.clearTimeout(bounceTimer);
    bounceTimer = window.setTimeout(function () {
      root.classList.remove("is-bouncing");
    }, 680);
  }

  function heart() {
    if (reduce.matches) return;
    var node = document.createElement("span");
    node.className = "desk-pet-heart";
    node.setAttribute("aria-hidden", "true");
    node.textContent = "♥";
    node.style.setProperty("--dx", (Math.random() * 26 - 13).toFixed(0) + "px");
    node.style.setProperty("--rot", (Math.random() * 18 - 9).toFixed(0) + "deg");
    root.appendChild(node);
    node.addEventListener("animationend", function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 1100);
  }

  function nextPose() {
    index = (index + 1) % poses.length;
    var pose = poses[index];
    art.src = pose.src;
    art.width = pose.width;
    art.height = pose.height;
    root.dataset.pose = pose.name;
    speak(pose.line);
    bounce();
    heart();
  }

  button.addEventListener("click", nextPose);

  window.addEventListener("load", function () {
    poses.forEach(function (pose) {
      if (pose.src === art.getAttribute("src")) return;
      var preload = new Image();
      preload.src = pose.src;
    });
  }, { once: true });

  window.__QISH_DESK_PET__ = {
    get pose() { return root.dataset.pose; },
    get index() { return index; },
    get message() { return bubble.textContent; },
    get speaking() { return bubble.classList.contains("is-speaking"); },
    next: function () { button.click(); }
  };
})();

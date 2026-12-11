/* ============================================================
   LU BAN - business.js
   Section 07: illustrative revenue build chart.
   Hypothetical figures only, never presented as a forecast.
   ============================================================ */
(function () {
  "use strict";

  var built = false;

  function build() {
    if (built) return;
    var canvas = document.querySelector("#biz-growth");
    if (!canvas) return;
    built = true;

    if (!window.Chart) {
      var wrap = canvas.parentElement;
      wrap.classList.add("chart-missing");
      return;
    }
    Chart.defaults.color = "#A7B1BC";
    Chart.defaults.borderColor = "rgba(255, 255, 255, 0.08)";
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

    var quarters = ["Y1 Q1", "Y1 Q2", "Y1 Q3", "Y1 Q4", "Y2 Q1", "Y2 Q2", "Y2 Q3", "Y2 Q4", "Y3 Q1", "Y3 Q2", "Y3 Q3", "Y3 Q4"];
    new Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels: quarters,
        datasets: [
          {
            label: "Project services (development, prototyping, coordination)",
            data: [20, 38, 60, 90, 130, 180, 240, 310, 395, 490, 600, 725],
            borderColor: "#D6A85F",
            borderWidth: 2,
            tension: 0.35,
            fill: true,
            backgroundColor: "rgba(214, 168, 95, 0.10)",
            pointRadius: 0,
            pointHoverRadius: 4,
            pointBackgroundColor: "#E9C98D"
          },
          {
            label: "Platform and recurring (subscriptions, enterprise)",
            data: [2, 5, 10, 18, 30, 48, 75, 112, 165, 235, 330, 455],
            borderColor: "#43B5A0",
            borderWidth: 2,
            tension: 0.35,
            fill: true,
            backgroundColor: "rgba(67, 181, 160, 0.08)",
            pointRadius: 0,
            pointHoverRadius: 4,
            pointBackgroundColor: "#7FD8C6"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { callback: function (v) { return "$" + v + "k"; } }
          }
        },
        plugins: {
          legend: {
            position: "bottom",
            labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: "line" }
          },
          tooltip: {
            backgroundColor: "#17212B",
            borderColor: "#293642",
            borderWidth: 1,
            callbacks: {
              label: function (ctx) { return " " + ctx.dataset.label.split(" (")[0] + ": $" + ctx.parsed.y + "k"; }
            }
          }
        }
      }
    });
  }

  // Build when the section scrolls into view so the animation plays.
  var section = document.getElementById("business");
  if (section && "IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          build();
          obs.disconnect();
        }
      });
    }, { threshold: 0.25 });
    obs.observe(section);
  } else {
    build();
  }
})();

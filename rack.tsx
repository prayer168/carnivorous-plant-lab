import { useState } from "react";
export const zones = Array.from({ length: 9 }, (_, i) => "Z0" + (i + 1));
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function Plant({ kind }: { kind: number }) {
  return (
    <g>
      {seq(9).map((i) => (
        <g
          key={i}
          transform={
            "rotate(" +
            (i % 2 ? 1 : -1) * (8 + i * 7) +
            ") scale(" +
            (1 - i * 0.046) +
            ")"
          }
        >
          <path
            d="M0 0 Q-13 -26 -2 -56 Q14 -43 0 0"
            fill={i % 3 ? "url(#shoot)" : "url(#sage)"}
            stroke="#466733"
            strokeWidth=".6"
          />
          <path
            d="M0 0 Q0 -29 -2 -55 M0 -27 l6 -8 M-1 -38 l-5 -6"
            stroke="#dbeb88"
            fill="none"
            strokeWidth=".72"
          />
          {kind === 0 ? (
            <g transform="translate(-2 -56)">
              <path
                d="M0 1 Q-21 0 -15 -16 Q-4 -22 0 -2 Q3 -22 15 -16 Q21 0 0 1"
                fill="url(#ruby)"
                stroke="#a7cb48"
                strokeWidth="2"
              />
              {seq(9).map((k) => (
                <path
                  key={k}
                  d={"M" + (k * 4 - 16) + " -13 l" + (k - 4) + " -7"}
                  stroke="#98af33"
                  strokeWidth=".8"
                />
              ))}
            </g>
          ) : kind === 1 ? (
            <g transform="translate(-2 -50)">
              <path
                d="M-4 0 L-9 -25 Q-7 -33 8 -27 L4 0Z"
                fill="url(#cup)"
                stroke="#687623"
              />
              <ellipse
                cy="-27"
                rx="9"
                ry="3"
                fill="#702832"
                stroke="#dd9d66"
                strokeWidth="2"
              />
              <path d="M-8 -28 Q-12 -40 2 -39 Q10 -33 -6 -31" fill="#a5b446" />
            </g>
          ) : (
            <g>
              {seq(9).map((k) => (
                <g
                  key={k}
                  transform={
                    "translate(" + (k % 2 ? -6 : 5) + " " + (-29 - k * 3) + ")"
                  }
                >
                  <path
                    d={"M0 0l" + (k % 2 ? -4 : 4) + " -4"}
                    stroke="#b84436"
                  />
                  <circle
                    cx={k % 2 ? -4 : 4}
                    cy="-4"
                    r="1.65"
                    fill="#e84f38"
                    stroke="#fff3d9"
                    strokeWidth=".5"
                  />
                </g>
              ))}
            </g>
          )}
        </g>
      ))}
      <path d="M-38 -4H38L29 31H-29Z" fill="url(#pot)" />
      <ellipse
        cy="-3"
        rx="38"
        ry="6.5"
        fill="#543827"
        stroke="#c47551"
        strokeWidth="3"
      />
      {seq(23).map((k) => (
        <ellipse
          key={k}
          cx={Math.sin(k * 11) * 30}
          cy={-2 + Math.cos(k * 7) * 3}
          rx="2.6"
          ry="1.6"
          fill={k % 2 ? "#bf905f" : "#79644d"}
        />
      ))}
      <path d="M-35 6H35M-31 25H31" stroke="#e3a878" opacity=".6" />
    </g>
  );
}
function Board() {
  return (
    <g>
      <rect width="34" height="24" rx="2" fill="#163d44" stroke="#4e6864" />
      <rect x="4" y="4" width="13" height="15" fill="url(#steel)" />
      <rect x="21" y="7" width="8" height="9" fill="#131f29" />
      {seq(10).map((k) => (
        <path
          key={k}
          d={"M" + (3 + k * 3) + " 1v2m0 17v2"}
          stroke="#e8ce78"
          strokeWidth="1.5"
        />
      ))}
    </g>
  );
}
function Cell({
  k,
  cut = false,
  top = false,
  side = false,
}: {
  k: number;
  cut?: boolean;
  top?: boolean;
  side?: boolean;
}) {
  if (side)
    return (
      <g>
        <path
          d="M-86 -56H84V49H-86Z"
          stroke="#6f9c94"
          fill="url(#glass)"
          strokeWidth="2"
        />
        <path d="M-85 35H84V48H-85Z" fill="#92cac7" />
        <g transform="translate(-20 8) scale(.83)">
          <Plant kind={k % 3} />
        </g>
        <path
          d="M-54 -63V-30H-68V8M49 -63V-30H64V16"
          stroke="#4e6b63"
          fill="none"
          strokeWidth="2"
        />
        <rect
          x="-73"
          y="-35"
          width="16"
          height="19"
          fill="#f5ffff"
          stroke="#639a90"
        />
        <rect
          x="40"
          y="-33"
          width="16"
          height="8"
          fill="white"
          stroke="#639a90"
        />
        <path d="M49 3H79L76 34H53Z" fill="#b0dcdf" stroke="#477a7f" />
        <path d="M64 -12V28" stroke="#214554" strokeWidth="5" />
        <g transform="translate(-88 6) scale(.74)">
          <Board />
        </g>
        <path d="M-78 -66h52M23 -66h52" stroke="#fff4b6" strokeWidth="9" />
      </g>
    );
  if (top)
    return (
      <g>
        <rect
          x="-87"
          y="-57"
          width="174"
          height="114"
          rx="8"
          fill="#dbebe1"
          stroke="#699b92"
          strokeWidth="3"
        />
        <circle r="48" fill="#ab6249" />
        <circle r="43" fill="#584332" />
        {seq(12).map((i) => (
          <g key={i} transform={"rotate(" + i * 30 + ")"}>
            <path
              d="M0 0Q-16 -40 0 -52 Q15 -41 0 0"
              fill="url(#shoot)"
              stroke="#708842"
            />
            <ellipse
              cy="-45"
              rx="5"
              ry="9"
              fill={k % 3 === 0 ? "#b04e3e" : "#c5d879"}
            />
          </g>
        ))}
        <g transform="translate(-78 -48)">
          <Board />
        </g>
        <circle cx="65" cy="33" r="13" stroke="#467784" fill="#b0dae9" />
        <path
          d="M-82 -34H82M-82 34H82"
          stroke="#f9efad"
          strokeDasharray="6 5"
          strokeWidth="6"
          opacity=".78"
        />
      </g>
    );
  return (
    <g transform={side ? "translate(-4 0) scale(.82 1)" : ""}>
      <path
        d="M-90 -50L-77 -65H90V38L78 53H-90Z"
        fill="url(#glass)"
        stroke="#7eaaa5"
        strokeWidth="1.2"
      />
      <path d="M-88 42H77L88 32H-74Z" fill="#77b4b5" />
      <rect x="-88" y="42" width="165" height="10" fill="#95d3cf" />
      <g transform="translate(-6 9) scale(.88)">
        <Plant kind={k % 3} />
      </g>
      <path
        d="M-80 -29V-58H60V-37 M-73 -13V23H-75"
        fill="none"
        stroke="#315658"
        strokeWidth="1.8"
      />
      <g transform="translate(-85 -37)">
        <rect width="15" height="22" rx="2" fill="white" stroke="#769a97" />
        {seq(4).map((i) => (
          <path
            key={i}
            d={"M3 " + (4 + i * 4) + "h9"}
            stroke="#436768"
            strokeWidth="1.8"
          />
        ))}
      </g>
      <g transform="translate(-85 6) scale(.8)">
        <Board />
      </g>
      <rect x="-60" y="-53" width="18" height="11" rx="2" fill="#41777a" />
      <circle cx="-51" cy="-48" r="4" fill="#e8bb57" />
      <rect
        x="48"
        y="-40"
        width="21"
        height="10"
        rx="2"
        fill="#f6fbf6"
        stroke="#6a9790"
      />
      <rect x="53" y="-43" width="11" height="4" fill="#284956" />
      <path d="M48 12H75L72 43H51Z" fill="#beebef" stroke="#68a4a1" />
      <path d="M51 25H73L71 41H53Z" fill="#6cbaca" />
      <path
        d="M62 31V-6Q62 -20 84 -20V30"
        stroke="#2d4a4c"
        strokeWidth="2.5"
        fill="none"
      />
      <path d="M62 -2V34" stroke="#2e565a" strokeWidth="6" />
      {cut ? (
        <g>
          <path d="M-36 10H26L20 36H-30Z" fill="#73523a" />
          {seq(7).map((i) => (
            <path
              key={i}
              d={"M-5 9q" + (i * 5 - 15) + " 10 " + (i * 7 - 21) + " 23"}
              stroke="#ffe6ac"
              strokeWidth="1"
              fill="none"
            />
          ))}
        </g>
      ) : (
        <path
          d="M-90 -50H78V53H-90Z M78 -50L90 -65V38L78 53Z"
          fill="url(#glass)"
          stroke="#7fadac"
          strokeWidth="1.3"
        />
      )}
      <path
        d="M-89 -49H77L89 -64M-87 -45V47"
        stroke="#fff"
        strokeWidth="2"
        fill="none"
      />
    </g>
  );
}
export function Rack({
  active,
  onPick,
  has,
  readings,
}: {
  active: number;
  onPick: (k: number) => void;
  has: boolean[];
  readings: string[];
}) {
  const [view, set] = useState(0);
  const focus = view === 3;
  const gradients = [
    ["steel", "#46625b", "#edf3ef", "#829d96"],
    ["shoot", "#19481f", "#669b31", "#ceeb67"],
    ["sage", "#92a336", "#a9cf62", "#f4e895"],
    ["pot", "#744532", "#d88d63", "#874733"],
    ["ruby", "#682632", "#cd5148", "#e0ae70"],
    ["cup", "#638137", "#c7c849", "#bc553c"],
  ];
  return (
    <div className="rack">
      <div className="switches">
        {["正面", "俯視", "側面", "單格剖面"].map((v, i) => (
          <button key={i} aria-pressed={view === i} onClick={() => set(i)}>
            {v}
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 680 562"
        role="group"
        aria-label="三層九格栽培架示意，可選擇模組"
      >
        <defs>
          {gradients.map(([id, a, b, c]) => (
            <linearGradient key={id} id={id}>
              <stop stopColor={a} />
              <stop offset=".45" stopColor={b} />
              <stop offset="1" stopColor={c} />
            </linearGradient>
          ))}
          <linearGradient id="glass" x2="1" y2="1">
            <stop stopColor="#fff" stopOpacity=".72" />
            <stop offset=".45" stopColor="#96c8c1" stopOpacity=".09" />
            <stop offset=".52" stopColor="white" stopOpacity=".25" />
            <stop offset="1" stopColor="#6cabbe" stopOpacity=".12" />
          </linearGradient>
          <linearGradient id="beam" x2="0" y2="1">
            <stop stopColor="#ffef92" stopOpacity=".62" />
            <stop offset="1" stopColor="#fff7c3" stopOpacity="0" />
          </linearGradient>
        </defs>
        {focus ? (
          <g>
            <g transform="translate(348 266) scale(2.37)">
              <Cell k={active} cut />
            </g>
            {[
              [165, 206, 54, 88, "溫濕度"],
              [228, 153, 217, 47, "CO₂"],
              [487, 167, 572, 88, "照度"],
              [174, 303, 65, 452, "ESP32"],
              [496, 332, 572, 459, "pH 取樣杯"],
              [333, 340, 338, 495, "根部與介質"],
            ].map(([x, y, a, b, v]) => (
              <g key={v}>
                <path
                  d={"M" + x + " " + y + "L" + a + " " + b}
                  stroke="#28574c"
                  strokeWidth="2"
                  fill="none"
                />
                <circle cx={x} cy={y} r="6" fill="#ac4044" stroke="white" />
                <rect
                  x={+a - 54}
                  y={+b - 17}
                  width="108"
                  height="34"
                  rx="10"
                  fill="#173e32"
                />
                <text
                  x={a}
                  y={+b + 6}
                  fontSize="17"
                  textAnchor="middle"
                  fill="white"
                >
                  {v}
                </text>
              </g>
            ))}
          </g>
        ) : (
          <g>
            {[19, 643].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="13"
                  width="18"
                  height="534"
                  rx="4"
                  fill="url(#steel)"
                />
                {seq(40).map((i) => (
                  <circle
                    key={i}
                    cx={x + 8}
                    cy={20 + i * 13}
                    r="2.5"
                    fill="#4f6868"
                  />
                ))}
              </g>
            ))}
            {seq(3).map((r) => (
              <g key={r} transform={"translate(0 " + (r * 175 + 17) + ")"}>
                <rect
                  x="11"
                  width="658"
                  height="13"
                  rx="4"
                  fill="url(#steel)"
                />
                <rect
                  x="54"
                  y="12"
                  width="572"
                  height="7"
                  rx="3"
                  fill="#fffacb"
                />
                <path d="M54 18H626L647 117H33Z" fill="url(#beam)" />
                {seq(3).map((c) => {
                  const k = r * 3 + c;
                  return (
                    <g
                      key={k}
                      className="bay"
                      role="button"
                      tabIndex={0}
                      aria-label={"選取 M0" + (k + 1)}
                      aria-pressed={k === active}
                      onClick={() => onPick(k)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onPick(k);
                        }
                      }}
                      transform={"translate(" + (135 + 205 * c) + " 96)"}
                    >
                      <rect
                        className="frame"
                        x="-98"
                        y="-76"
                        width="196"
                        height="149"
                        rx="10"
                        fill={active === k ? "#f8ffda" : "transparent"}
                        stroke={active === k ? "#538d45" : "transparent"}
                        strokeWidth="3"
                      />
                      <Cell k={k} top={view === 1} side={view === 2} />
                      {readings[k] && (
                        <g transform="translate(-91 -73)">
                          <rect
                            width="116"
                            height="29"
                            rx="6"
                            fill="#143d33"
                            opacity=".94"
                          />
                          <text
                            x="58"
                            y="21"
                            fontSize="18"
                            textAnchor="middle"
                            fill="#fff"
                          >
                            {readings[k]}
                          </text>
                        </g>
                      )}
                      <rect
                        x="-44"
                        y="41"
                        width="88"
                        height="29"
                        rx="7"
                        fill={k === active ? "#173e32" : "white"}
                        stroke="#94ada2"
                      />
                      <circle
                        cx="-29"
                        cy="55"
                        r="5"
                        fill={has[k] ? "#86bc53" : "#acb8b5"}
                      />
                      <text
                        x="6"
                        y="62"
                        fontSize="20"
                        textAnchor="middle"
                        fontWeight="bold"
                        fill={k === active ? "white" : "#173e32"}
                      >
                        M0{k + 1}
                      </text>
                    </g>
                  );
                })}
              </g>
            ))}
            <rect
              x="11"
              y="541"
              width="658"
              height="14"
              rx="4"
              fill="url(#steel)"
            />
          </g>
        )}
      </svg>
      <small>
        {
          [
            "三層共用環境，燈具依層分組。",
            "各層分開俯視，虛線為前後兩排燈的位置。",
            "各格側面展開示意，非等比例。",
            "探頭量測取樣杯內的水樣。",
          ][view]
        }{" "}
        植物配置僅供示意。
      </small>
    </div>
  );
}

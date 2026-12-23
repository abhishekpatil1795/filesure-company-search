/** Decorative line drawing. All buildings share a common ground line. */
export function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 510 142"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern id="windows" width="6" height="7" patternUnits="userSpaceOnUse">
          <rect width="2.5" height="3.5" fill="currentColor" opacity=".6" stroke="none" />
        </pattern>
        <pattern id="floors" width="6" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 2h6" />
        </pattern>
        <g id="palm">
          <path d="M0 0q4-18 1-32M3 0q3-17-2-32" />
          <path
            fill="var(--pale)"
            d="M1-32Q-8-41-17-29Q-8-33-1-31Q-12-30-11-17Q-5-29 1-30Q-4-24 1-18Q2-28 4-30Q13-25 14-19Q15-29 6-32Q12-33 19-29Q13-39 3-34Q4-41 10-44Q1-44 1-35Q-3-43-11-41Q-3-38 1-32Z"
          />
        </g>
        <g id="turret" fill="var(--light)">
          <path d="M0 0v-79h14V0M-1-80h16v-3H-1zM1-83v-9h12v9M0-92h14q1-4-7-9q-8 5-7 9M7-101v-6" />
          <path d="M4-85v-4q1-3 2 0v4m3 0v-4q1-3 2 0v4M1-77h12M1-74h12M4-67v48m6-48v48M0-13h14M0-9h14" />
        </g>
        <g id="arch">
          <path d="M0 0v-23q0-5 6-8q6 3 6 8V0M1-19h10M1-15h10M1-11h10" fill="var(--pale)" />
        </g>
      </defs>
      <g stroke="none" fill="var(--pale)">
        <circle cx="305" cy="66" r="58" opacity=".66" />
        <path d="M21 140v-17h13v-9h12v-11h16v16h14v-25h22v25h25V66h18v39h14V78h17V63h13v51h14V80h18V50h11v-4h8v4h5v54h45v-8h32V65h21V49h18v55h19V76h13V39h19v68h17V70h18v28h20v19h14v23Z" />
      </g>
      <g opacity=".74">
        <path d="M64 88h29m-24-7h17q-7-12-16-3q-9-18-23 0h-9m313-50h17q-7-8-14-6q-8-16-22 0h-8m51 8h12M181 45h22m-26-7h27q-5-8-10-4q-6-12-15 0h-9" />
        <path d="M106 56q4-2 8 3q1-6 8-8m5-7q5 0 7 3q1-4 6-6m298 10q5-2 8 3q2-5 7-6M224 23q4 0 6 3q0-4 5-5" />
      </g>
      <g fill="var(--light)">
        <path d="M134 141V83l22-8v66M144 80v61M154 76V57h16v84" />
        <path d="M175 140V73l10-6h14v73M185 67v73M191 67V56" />
        <path d="M178 82v55m3-57v57m7-64h8v62h-8z" fill="url(#floors)" />
        <path d="M351 141V53l25-12v100M351 59l25-12M357 56v85m6-88v88m6-91v91" />
        <path d="M376 141V86l14-7h20v62M390 79v62M384 81V60h15v19" />
        <path d="M415 141V66h18v75M417 66v-4h13v4m-6-4V46" />
        <path d="M438 141v-38h19v38M441 101v-5h10v6" />
      </g>
      <g stroke="none" fill="url(#windows)">
        <path d="M156 60h11v77h-11zM136 86h7v51h-7zM392 83h16v55h-16zM442 106h14v35h-14z" />
      </g>
      <path fill="url(#floors)" d="M418 72h12v65h-12zM146 84h6v53h-6z" />
      <g transform="translate(221 141)">
        <path d="M0 0v-61l24-6v-10h62v10l24 6V0Z" fill="var(--light)" />
        <path d="M15-60h80M16-56h78M15-42h80M15-39h80M24-66h62M24-70h62M27-76v-5h56v5" />
        <path d="M31 0v-63h48V0M35 0v-28Q35-44 55-54Q75-44 75-28V0" fill="var(--light)" />
        <path d="M39 0v-28Q39-42 55-49Q71-42 71-28V0" fill="var(--pale)" />
        <path d="M42 0v-28Q42-39 56-47Q71-41 71-28V0" fill="var(--canvas)" />
        <path d="M34-58h42M31-13h5m38 0h5M31-10h5m38 0h5M50-73h10M44-68h22" />
        <use href="#arch" x="16" />
        <use href="#arch" x="82" />
        <use href="#turret" />
        <use href="#turret" x="96" />
        <path d="M-3 0h116M0-4h35m40 0h35M21-66v-9l2-6l2 6v9m60 0v-9l2-6l2 6v9" />
      </g>
      <g>
        <path d="M9 133q52 2 93-48q31 36 81 44M10 137h173m-161-4v4m12-5v5m12-9v9m12-13v13m12-21v21m12-31v31m11-42v42m21-39v39m10-29v29m11-22v22m11-17v17m11-11v11" />
        <path d="M97 141l4-64h3l5 64h-4l-3-41l-1 41z" fill="var(--light)" />
      </g>
      <use href="#palm" transform="translate(199 141) scale(1.18)" />
      <use href="#palm" transform="translate(180 141) scale(.7)" />
      <use href="#palm" transform="translate(347 141) scale(-1 1)" />
      <use href="#palm" transform="translate(373 141) scale(.76)" />
      <use href="#palm" transform="translate(466 141) scale(-1.15 1.15)" />
      <path
        fill="var(--pale)"
        d="M24 141q6-10 14-6q8-12 18 1q5-12 17-7q7-11 19 7l4 5m9 0q2-13 13-7q6-14 17-6q8-8 13 2q12-3 17 11m212 0q6-15 19-11q9-11 21 2q9-8 16 2q13-11 20 7m11 0q10-14 20-8q5-12 16 8"
      />
    </svg>
  )
}

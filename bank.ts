export const topics = [
  "Quadratic equations",
  "Real numbers",
  "Polynomials",
  "Linear equations",
  "Arithmetic progressions",
  "Trigonometry",
  "Coordinate geometry",
  "Probability",
  "Light and reflection",
  "Refraction",
  "Electricity",
  "Magnetic effects of electric current",
  "Chemical reactions",
  "Acids, bases and salts",
  "Metals and non-metals",
  "Carbon and its compounds",
];
export const subjects = ["Mathematics", "Physics", "Chemistry"];
export const subject = (i: number) => subjects[i < 8 ? 0 : i < 12 ? 1 : 2];
export const levels = ["Beginner", "Intermediate", "Expert"];
export const bank = `
Solve x² = 25|x = ±5|x = 5 only|Both 5 and −5 square to 25.|Try a negative input|missing condition
Solve x² = 49|x = ±7|x = 7 only|7 × 7 and (−7) × (−7) both give 49.|Test both signs|missing condition
Solve x² − 4x = 0|x = 0 or 4|x = 4 only|Factor as x(x − 4). Either factor can vanish.|Can you divide by x?|logic
Real roots of x² + 4 = 0|None|±2|A real square cannot equal −4.|Check the sign of the constant|assumption
HCF of 18 and 24|6|3|18 = 3 × 6 and 24 = 4 × 6, with 3 and 4 coprime.|Look for a larger divisor|calculation
LCM of 8 and 12|24|96|Use the highest prime powers, 2³ × 3.|List multiples of 12|calculation
Decimal expansion of 7/40|Terminating|Non-terminating|40 = 2³ × 5 has no prime factors other than 2 and 5.|Factor the denominator|concept
Is √18 rational?|No|Yes|√18 = 3√2 and √2 is irrational.|Extract a perfect square|logic
Zero of 2x − 8|4|−4|Set 2x − 8 to zero and divide 8 by 2.|Substitute the candidate|calculation
Sum of zeros of x² − 7x + 6|7|−7|The sum is −b/a with b = −7.|Check the sign of b|formula
Product of zeros of 2x² + x − 8|−4|−8|The product is c/a, so divide −8 by 2.|Check the leading coefficient|formula
Degree of (x + 1)² − x²|1|2|Expanding leaves 2x + 1 after cancellation.|Expand before counting powers|assumption
2x + 3 = 11|x = 4|x = 7|Subtract 3 from both sides then halve 8.|Undo addition first|calculation
3x − 2 = 13|x = 5|x = 11/3|Add 2 to each side before dividing by 3.|Undo subtraction|logic
x + y = 7 and x − y = 1|x = 4, y = 3|x = 3, y = 4|Adding gives 2x = 8. Substitute into the sum.|Add the equations|calculation
2x + y = 4 and 4x + 2y = 9|No solution|One solution|Doubling the first requires 8 on the right, incompatible with 9.|Compare coefficient ratios|logic
Next term after 3, 7, 11 in an AP|15|14|Add the common difference 4 to 11.|Subtract neighbours|calculation
10th term for a = 2, d = 3|29|32|There are nine jumps from term one to ten, so use 2 + 9 × 3.|Count gaps|formula
Sum of integers 1 through 20|210|200|Ten pairs of opposite ends each total 21.|Pair first and last|calculation
AP 12, 8, 4 has common difference|−4|4|Subtract the preceding term from the next, 8 − 12.|Keep the order|concept
sin 30°|1/2|√3/2|In a 30-60-90 triangle the side opposite 30° is half the hypotenuse.|Use opposite over hypotenuse|concept
tan 45°|1|0|The legs of a right isosceles triangle are equal.|Compare opposite and adjacent|formula
sin² θ + cos² θ|1|2|Divide the Pythagorean identity for a right triangle by hypotenuse squared for acute θ. The identity extends to all real angles.|Use the unit circle|formula
tan 90°|Undefined|0|Cosine is zero there and division by zero is undefined.|Write tangent as a quotient|missing condition
Distance from (0,0) to (3,4)|5|7|Pythagoras gives √(9 + 16).|Draw a right triangle|formula
Midpoint of (2,6) and (4,8)|(3,7)|(6,14)|Average each coordinate separately.|Halve the sums|formula
Distance between (−2,1) and (3,1)|5|1|Horizontal separation is the absolute difference of the x coordinates.|Subtract a negative|calculation
Area of triangle (0,0), (4,0), (0,3)|6 square units|12 square units|A triangle occupies half its base-height rectangle.|Draw the bounding rectangle|formula
Probability of heads on one fair coin toss|1/2|1|One of two equally likely outcomes is heads.|Count possible outcomes|concept
P(even) on a fair six-sided die|1/2|1/3|Three of six faces are even, including 6.|List even faces|calculation
If P(A) = 0.35, P(not A) is|0.65|0.35|Complementary probabilities sum to one.|Subtract from unity|formula
Two independent fair coins give exactly one head with probability|1/2|1/3|HT and TH are two of four equally likely ordered pairs.|Distinguish HT from TH|assumption
A ray hits a plane mirror at 30° to its normal. Reflection angle|30°|60°|Incidence and reflection angles are equal about the normal.|Identify the reference line|concept
Object 2 m before a plane mirror. Object-image distance|4 m|2 m|The image lies another 2 m behind the mirror.|Count both sides|calculation
A convex rear-view mirror gives a real object an image that is|Virtual and diminished|Real and enlarged|Reflected rays diverge and their extensions meet behind the mirror.|Trace the extensions|concept
A concave mirror viewing an object inside its focal length forms an image that is|Virtual and upright|Real and inverted|The reflected rays diverge and meet only on backward extension.|Locate the object relative to F|missing condition
Light entering glass obliquely from air bends|Towards the normal|Away from the normal|Its speed drops in glass and its angle to the normal decreases.|Compare refractive indices|concept
Index for speed 2 × 10⁸ m/s with c = 3 × 10⁸ m/s|1.5|0.67|Absolute refractive index is c divided by speed in the medium.|Put vacuum speed on top|formula
Power of a lens with focal length +50 cm|+2 D|+0.02 D|Convert to 0.5 m before taking the reciprocal.|Check length units|units
At normal incidence from air into glass the transmitted ray|Continues straight|Changes direction|Both incidence and refraction angles are zero even though speed changes.|Measure from the normal|missing condition
SI unit of current|Ampere|Volt|Current is charge per time, measured in coulombs per second.|Distinguish current from voltage|units
Current through 4 Ω at 12 V|3 A|48 A|Divide voltage by resistance using Ohm’s law.|Rearrange V = IR|formula
Two 6 Ω resistors in parallel|3 Ω|12 Ω|Conductances add, so 1/R = 2/6.|Compare parallel with series|concept
Energy used by 100 W in 2 hours|0.2 kWh|200 kWh|Convert 100 W to 0.1 kW before multiplying by hours.|Match power units|units
Outside a bar magnet field lines run|North to south|South to north|A compass north pole points away from magnetic north pole of the bar and toward its south pole.|Follow a test north pole|concept
Field lines near a long straight current-carrying wire form|Concentric circles|Radial lines|Curled fingers around a thumb pointing along current show the field.|Use the right hand|concept
Reversing current alone in a solenoid|Swaps its poles|Leaves poles unchanged|The right-hand grip direction reverses with the current.|Reverse your curled fingers|logic
Force on a straight current-carrying wire parallel to a uniform magnetic field|Zero|Maximum|Only the perpendicular component of field contributes to the force.|Check the angle|missing condition
Balance H₂ + O₂ → H₂O|2H₂ + O₂ → 2H₂O|H₂ + O₂ → H₂O|Conserve four hydrogen and two oxygen atoms on each side.|Count oxygen atoms|calculation
Heating CaCO₃ to give CaO and CO₂ is|Decomposition|Combination|One reactant splits into two products.|Count reactants|concept
In CuO + H₂ → Cu + H₂O, CuO is|Reduced|Oxidised|Copper oxide loses oxygen to hydrogen.|Track oxygen transfer|concept
Iron rusts rapidly in clean air when it has|Moisture and oxygen|Dry oxygen alone|Water enables the electrochemical process involving oxygen.|Compare dry and damp nails|missing condition
Aqueous solution at pH 3 at 25 °C|Acidic|Basic|Its pH is below neutral 7.|Compare with neutral water|concept
Acid plus carbonate typically releases|Carbon dioxide|Hydrogen|Carbonic acid forms and decomposes to water and CO₂.|Recall the limewater test|concept
Formula of baking soda|NaHCO₃|Na₂CO₃|Sodium hydrogen carbonate contains a hydrogen carbonate ion.|Distinguish washing soda|formula
Dropping pH from 5 to 3 multiplies hydrogen ion activity by|100|2|Each unit decrease gives a tenfold rise.|Use a logarithmic scale|calculation
A liquid metal at 25 °C|Mercury|Iron|Mercury melts below room temperature and boils above it.|Compare melting points|concept
Bonding in crystalline NaCl|Ionic|Covalent|Oppositely charged sodium and chloride ions attract.|Track electron transfer|concept
Zinc placed in aqueous copper sulphate|Displaces copper|Cannot displace copper|Zinc is higher in the reactivity series than copper.|Compare reactivity|logic
Solid sodium chloride conducts electricity well|False|True|Its ions are fixed in a lattice until melted or dissolved.|Can charges move freely?|missing condition
Usual valency of carbon|4|2|Four valence electrons allow four shared pairs in methane.|Draw methane|concept
Formula of ethane|C₂H₆|C₂H₄|A single carbon-carbon bond leaves three C–H bonds on each carbon atom.|Count remaining valencies|formula
Functional group of ethanol|Hydroxyl|Carboxyl|The structure CH₃CH₂OH ends in an alcohol group.|Inspect the terminal group|concept
Successive members of an alkane homologous series differ by|CH₂|CH₃|Increasing n by one in CₙH₂ₙ₊₂ adds one carbon and two hydrogens.|Compare methane and ethane|formula
`
  .trim()
  .split("\n")
  .map((line, id) => {
    const [ask, right, wrong, why, hint, kind] = line.split("|");
    const t = id >> 2;
    const alternatives: Record<number, string[]> = {
      0: ["-5 and 5", "negative five also works", "−5 भी"],
      1: ["±7", "-7 and +7"],
      2: ["4 and 0"],
      3: ["no real roots"],
      7: ["irrational"],
      20: ["0.5", "50%"],
      23: ["not defined"],
      28: ["50%", "0.5"],
      29: ["3/6", "50%"],
      30: ["65%", "13/20"],
      31: ["2/4", "50%"],
      38: ["2 dioptres"],
      40: ["A", "C/s"],
      43: ["200 Wh"],
      47: ["0 N"],
      53: ["CO₂", "CO2"],
      56: ["Hg"],
      60: ["four"],
    };
    return {
      id,
      t,
      d: [0, 1, 1, 2][id % 4],
      ask,
      right,
      wrong,
      why,
      hint,
      kind,
      objective: topics[t] + " • " + ask,
      alternatives: alternatives[id] || [right],
      fault: "claim",
      clues: [
        topics[t] + " • " + kind,
        hint,
        why
          .split(" ")
          .slice(0, Math.ceil(why.split(" ").length * 0.55))
          .join(" ") + " …",
      ],
    };
  });

/* the week's view: how much of the plan is cooked, and how many portions to cook */
export const week = ({ done, of, portions }) => `
  <section class="s4-card">
    <div class="s4-stack">
      <h2 class="s4-title-medium">Cooked So Far</h2>
      <div class="s4-ring" data-value="${(done / of).toFixed(2)}" aria-label="Meals Cooked"><span class="s4-ring-value">${done} of ${of}</span></div>
      <label class="s4-body-medium" for="portions">Portions</label>
      <div class="s4-slider"><input type="range" id="portions" min="1" max="8" step="1" value="${portions}"></div>
    </div>
  </section>`;

document.addEventListener('DOMContentLoaded', () => {
  // Early-access form logic (index page)
  const form = document.getElementById('access-form');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();

    const btn = form.querySelector('button');
    if (!btn) return;

    const originalContent = btn.innerHTML;

    btn.innerText = 'Processing...';
    btn.style.opacity = '0.8';
    btn.disabled = true;

    setTimeout(() => {
      btn.innerText = 'You are on the list!';
      btn.style.background = 'var(--leaf)';
      btn.style.borderColor = 'var(--leaf)';
      btn.style.color = '#fff';
      form.reset();

      setTimeout(() => {
        btn.innerHTML = originalContent;
        btn.style.background = '';
        btn.style.borderColor = '';
        btn.style.color = '';
        btn.style.opacity = '1';
        btn.disabled = false;
      }, 4000);
    }, 1500);
  });


  // Pricing toggle (index page)
  const billingButtons = document.querySelectorAll('.billing-btn');
  const priceBlocks = document.querySelectorAll('.pricing-price');

  function setBilling(mode){
    billingButtons.forEach(b=>b.classList.toggle('is-active', b.dataset.billing===mode));

    priceBlocks.forEach(block=>{
      const amountEl = block.querySelector('.price-amount');
      const periodEl = block.querySelector('.price-period');
      if(!amountEl || !periodEl) return;

      const monthly = block.getAttribute('data-price-monthly') || '';
      const yearly = block.getAttribute('data-price-yearly') || '';
      const contract = block.getAttribute('data-price-contract') || '';

      if(mode==='yearly'){
        amountEl.textContent = yearly;
        periodEl.textContent = yearly && yearly !== 'Custom' && yearly !== '—' ? '/yr' : '';
      } else if(mode==='contract'){
        amountEl.textContent = contract;
        periodEl.textContent = contract && contract !== 'Custom' && contract !== '—' ? '' : (contract==='Custom' ? 'contract' : '');
      } else {
        amountEl.textContent = monthly;
        periodEl.textContent = monthly && monthly !== 'Custom' && monthly !== '—' ? '/mo' : '';
      }
    });
  }

  if(billingButtons.length && priceBlocks.length){
    billingButtons.forEach(btn=>{
      btn.addEventListener('click', ()=> setBilling(btn.dataset.billing || 'monthly'));
    });
    setBilling('monthly');
  }

});

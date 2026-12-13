function sweep() {
    anime({
        targets: document.querySelectorAll('.el, .button, .row, .buttons, .schrift'),
        translateX: [-233, 0],
        rotate: [90, 0],
        //delay: anime.stagger(50, { grid: [42, 2], easing: 'easeOutInElastic', from: 'center' })
    });
}

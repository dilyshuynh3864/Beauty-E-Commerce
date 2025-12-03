function initializeVoteButtons() {
    const voteButtons = document.querySelectorAll('.vote-btn');

    voteButtons.forEach(button => {
        // Remove any existing event listeners
        button.removeEventListener('click', handleVoteClick);

        // Add new event listener
        button.addEventListener('click', handleVoteClick);
    });
}

function handleVoteClick(e) {
    e.stopPropagation(); // Prevent post click when voting

    const button = e.currentTarget;
    const isVoted = button.classList.contains('voted');

    // Toggle the voted state
    button.classList.toggle('voted');

    // Apply visual changes
    if (!isVoted) {
        // Vote
        button.style.backgroundColor = 'var(--dark-pink)';
        button.style.color = 'white';
        button.style.transform = 'scale(1.1)';
        button.style.borderColor = 'var(--dark-pink)';

        // Add a small animation
        button.style.transition = 'all 0.3s ease';
        setTimeout(() => {
            button.style.transform = 'scale(1)';
        }, 200);

    } else {
        // Unvote
        button.style.backgroundColor = '';
        button.style.color = '';
        button.style.transform = 'scale(1)';
        button.style.borderColor = '';
    }
}
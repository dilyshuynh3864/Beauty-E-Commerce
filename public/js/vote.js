document.addEventListener("DOMContentLoaded", function () {
    const voteButtons = document.querySelectorAll(
        ".vote-btn, .action-reddit"
    );

    voteButtons.forEach((button) => {
        // Only add functionality to buttons that contain heart emoji or "Like"
        if (
            button.textContent.includes("❤️") ||
            button.textContent.includes("Like")
        ) {
            button.addEventListener("click", function () {
                // Toggle the voted state
                this.classList.toggle("voted");

                // Change color based on voted state
                if (this.classList.contains("voted")) {
                    this.style.backgroundColor = "#e91e63";
                    this.style.color = "white";
                    this.style.transform = "scale(1.1)";
                } else {
                    this.style.backgroundColor = "";
                    this.style.color = "";
                    this.style.transform = "scale(1)";
                }
            });
        }
    });
});
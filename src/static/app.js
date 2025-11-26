document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.dataset.activity = name;

        const spotsLeft = details.max_participants - details.participants.length;
        const participantsList = details.participants.length > 0
          ? details.participants.map(p => `
            <li data-email="${p}">
              <span class="participant-email">${p}</span>
              <button class="delete-participant" data-activity="${name}" data-email="${p}" title="Unregister">✕</button>
            </li>
          `).join("")
          : "<li><em>No participants yet</em></li>";

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-left">${spotsLeft}</span> spots left</p>
          <div class="participants-section">
            <strong>Signed Up:</strong>
            <ul class="participants-list">
              ${participantsList}
            </ul>
          </div>
        `;

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle click on delete (event delegation)
  activitiesList.addEventListener('click', async (e) => {
    const btn = e.target.closest('.delete-participant');
    if (!btn) return;

    const activity = btn.dataset.activity;
    const email = btn.dataset.email;

    if (!activity || !email) return;

    if (!confirm(`Unregister ${email} from ${activity}?`)) return;

    try {
      const resp = await fetch(`/activities/${encodeURIComponent(activity)}/participants?email=${encodeURIComponent(email)}`, {
        method: 'DELETE'
      });

      const result = await resp.json();

      if (resp.ok) {
        // remove the list item
        const li = btn.closest('li');
        if (li) li.remove();

        // update spots-left
        const card = activitiesList.querySelector(`.activity-card[data-activity="${CSS.escape(activity)}"]`);
        if (card) {
          const spotsEl = card.querySelector('.spots-left');
          if (spotsEl) {
            const current = parseInt(spotsEl.textContent, 10);
            if (!isNaN(current)) spotsEl.textContent = String(current + 1);
          }
        }

        messageDiv.textContent = result.message || 'Unregistered successfully';
        messageDiv.className = 'success';
        messageDiv.classList.remove('hidden');
        setTimeout(() => messageDiv.classList.add('hidden'), 4000);
      } else {
        messageDiv.textContent = result.detail || 'Failed to unregister';
        messageDiv.className = 'error';
        messageDiv.classList.remove('hidden');
      }
    } catch (err) {
      console.error('Error unregistering:', err);
      messageDiv.textContent = 'Failed to unregister. Please try again.';
      messageDiv.className = 'error';
      messageDiv.classList.remove('hidden');
    }
  });

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        // Update UI immediately: add participant to the activity card and decrement spots
        try {
          const card = activitiesList.querySelector(`.activity-card[data-activity="${CSS.escape(activity)}"]`);
          if (card) {
            const ul = card.querySelector('.participants-list');
            if (ul) {
              // remove "No participants yet" placeholder if present
              const firstLi = ul.querySelector('li');
              if (firstLi && firstLi.querySelector && firstLi.querySelector('em')) {
                ul.innerHTML = '';
              }

              const li = document.createElement('li');
              li.dataset.email = email;

              const span = document.createElement('span');
              span.className = 'participant-email';
              span.textContent = email;

              const btn = document.createElement('button');
              btn.className = 'delete-participant';
              btn.dataset.activity = activity;
              btn.dataset.email = email;
              btn.title = 'Unregister';
              btn.textContent = '✕';

              li.appendChild(span);
              li.appendChild(btn);
              ul.appendChild(li);

              const spotsEl = card.querySelector('.spots-left');
              if (spotsEl) {
                const current = parseInt(spotsEl.textContent, 10);
                if (!isNaN(current)) spotsEl.textContent = String(Math.max(0, current - 1));
              }
            }
          }
        } catch (uiErr) {
          console.error('Error updating UI after signup:', uiErr);
        }
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});

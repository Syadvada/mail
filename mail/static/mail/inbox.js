document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', () => {
    compose_email();
  });

  // Handle the composition form submission
  document.querySelector('#compose-form').addEventListener('submit', send_email);

  // By default, load the inbox
  load_mailbox('inbox');
});

function compose_email(email = null) {

  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  if(email == null) {
    // Clear out composition fields for a new email
    document.querySelector('#compose-recipients').value = '';
    document.querySelector('#compose-subject').value = '';
    document.querySelector('#compose-body').value = '';
  } else {
    // Pre-fill composition fields for a reply
    document.querySelector('#compose-recipients').value = email.sender;
    document.querySelector('#compose-subject').value = email.subject.startsWith('Re') ? email.subject : `Re: ${email.subject}`;
    document.querySelector('#compose-body').value =
    `\n\nOn ${email.timestamp}, ${email.sender} wrote:\n\n${email.body}`;

    // Position cursor at the beginning of the textarea
    document.querySelector('#compose-body').focus();
    document.querySelector('#compose-body').setSelectionRange(0, 0);
  }
}

function send_email(event) {
  // Prevent the default form submission behavior
  event.preventDefault();

  // Collect the form data
  let recipients = document.querySelector('#compose-recipients').value;
  let subject = document.querySelector('#compose-subject').value;
  let body = document.querySelector('#compose-body').value;

  // Send the data to the server (Django) using fetch
  fetch('/emails', {
    method: 'POST',
    body: JSON.stringify({
      recipients: recipients,
      subject: subject,
      body: body
    })
  })
  // Process the response from the server/Django
  .then(response => response.json())
  .then(result => {
    // Check whether Django returned an error or success message
    if (result.error) {
      // Display the error message to the user
      alert(`Error: ${result.error}`);
    } else {
      // If the email was sent successfully, load the sent mailbox
      load_mailbox('sent');
    }
  })
}

function load_mailbox(mailbox) {

  // Show the mailbox and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  // Show the mailbox name
  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  // Retrieve emails from the requested mailbox
 fetch(`/emails/${mailbox}`)
  .then(response => response.json())
  .then(emails => {
    // Loop through each email and create a div for it
    emails.forEach(email => {
      const div = document.createElement('div');
      div.className = 'email';
      div.style.cursor = 'pointer';

      // Differentiate read and unread emails
      div.style.backgroundColor = email.read ? '#e6e6e6' : 'white';

      // Display email information
      div.innerHTML = `<strong>${email.sender}</strong> ${email.subject} <span>${email.timestamp}</span>`;
            // Listen for click event and display the selected email
            console.log("Type of view_email:", typeof view_email);

      div.addEventListener('click', () => {
      view_email(email.id, mailbox);
    });
      document.querySelector('#emails-view').append(div);
    });
  });
}

function view_email(email_id, mailbox) {

  fetch(`/emails/${email_id}`)
  .then(response => response.json())
  .then(email => {

    // If unread, mark the email as read
    if (email.read == false) {
      fetch(`/emails/${email_id}`, {
        method: 'PUT',
        body: JSON.stringify({
          read: true
        })
      })
      .then(() => {
        display_email(email, mailbox);
      });

    } else {
      // If already read, display directly
      display_email(email, mailbox);
    }
  });
}


function display_email(email, mailbox) {

  const container = document.querySelector('#emails-view');

  // Clear the mailbox list
  container.innerHTML = '';

  // Create Back button
  const backButton = document.createElement('button');
  backButton.textContent = 'Back';
  backButton.addEventListener('click', () => load_mailbox(mailbox));
  container.append(backButton);

  // Display sender
  const sender = document.createElement('div');
  sender.textContent = `From: ${email.sender}`;

  // Display recipients
  const recipients = document.createElement('div');
  recipients.textContent = `To: ${email.recipients.join(', ')}`;

  // Display timestamp
  const timestamp = document.createElement('div');
  timestamp.textContent = email.timestamp;

  // Display subject
  const subject = document.createElement('div');
  subject.textContent = email.subject;

  // Display body
  const body = document.createElement('div');
  body.textContent = email.body;
  body.style.whiteSpace = 'pre-wrap';

  // Insert email details
  container.append(sender, recipients, timestamp, subject, body);

  // Show Archive button only when viewing inbox emails
  if (mailbox == 'inbox') {
    const archiveButton = document.createElement('button');
    archiveButton.textContent = 'Archive';

    archiveButton.addEventListener('click', () => {
      archive_email(email.id);
    });

    container.append(archiveButton);
  }

  // Show Reply button for all emails
  const replyButton = document.createElement('button');
  replyButton.textContent = 'Reply';
  replyButton.addEventListener('click', () => {
    compose_email(email);
  })
  container.append(replyButton);

  // Show Unarchive button only when viewing archived emails
  if (mailbox == 'archive') {
    const unarchiveButton = document.createElement('button');
    unarchiveButton.textContent = 'Unarchive';
    
    unarchiveButton.addEventListener('click', () => {
      unarchive_email(email.id);
    });
    container.append(unarchiveButton);
  }
}

// Archive an email
function archive_email(email_id) {
  fetch(`/emails/${email_id}`, {
    method: 'PUT',
    body: JSON.stringify({
      archived: true
    })
  })
  .then(() => {
    load_mailbox('inbox'); // Reload the inbox after archiving
  });
}

// Unarchive an email
function unarchive_email(email_id) {
  fetch(`/emails/${email_id}`, {
    method: 'PUT',
    body: JSON.stringify({
      archived: false
    })
  })
  .then(() => {
    load_mailbox('inbox'); // Reload the inbox after unarchiving
  })
}
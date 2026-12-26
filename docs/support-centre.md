<!-- coderabbit-ai-generated:v1 -->

# ALIX Help & Support

Open **Settings → Help & Support → Open Help & Support Centre** to submit a request, check replies, or search help articles. Each request has a reference number. When support marks it resolved, the requester can confirm the fix or reopen the ticket.

From **Admin Studio → Support dashboard**, administrators can view the full queue, assign tickets, escalate them, manage the help articles, and grant or revoke someone’s agent access under **Team access**. Agents can work only on tickets assigned to them, including sending replies and adding internal notes. The ticket’s administrative history records status changes and staff actions. Internal notes are absent from the requester’s thread, even when a note has an attachment.

Tickets, replies, articles, and role grants are stored in D1. Attachments are stored under a separate prefix in the media bucket and can only be downloaded through an access-checked ticket route. The form accepts PNG, JPEG, WebP, and PDF downloads up to 5 MB. It does not render uploaded documents inline.

In-app alerts cover receipt, replies, resolution, assignment, and escalation. If the API Worker has `RESEND_API_KEY` and `EMAIL_FROM` configured, a user with a verified email can select email alerts for support updates. Those emails contain a link and generic status text. They do not include the conversation or attachments.

## Rollout

Apply `0012_account_onboarding.sql` then `0013_support_centre.sql` before deploying the API Worker. Upload `alix-support.mjs` alongside `index.js` and the existing Web Push module. Preserve existing bindings and Cron Triggers. Deploy the web Worker with the Help & Support and onboarding assets, then verify the support page and anonymous API access. Exercise the full ticket flow with synthetic accounts in an isolated environment.

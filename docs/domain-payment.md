# RIENG Radio service suspension notice

The production site redirects normal page requests to `/account-suspended`, which displays the RIENG Radio service suspension notice.

The notice explains that the RIENG Radio server has been suspended by TrueHost because its hosting invoice is outstanding. It displays the TrueHost logo and links directly to the official Kenya Client Area:

https://truehost.co.ke/cloud/clientarea.php

The visitor signs in to TrueHost, opens the outstanding hosting invoice, and pays TrueHost directly inside the Client Area. This RIENG page does not collect money, request phone numbers, or initiate M-Pesa/STK payments.

The notice date is generated at request time using the `Africa/Nairobi` timezone.

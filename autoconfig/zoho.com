<clientConfig version="1.1">
	<carddavProvider id="CardDAVEngine">
		<carddavURL>https://contacts.zoho.com/carddav/%EMAILADDRESS%/default/contacts</carddavURL>
		<testcarddavURL>https://contacts.zoho.com/.well-known/carddav</testcarddavURL>
		<vCardVersion>3.0</vCardVersion>
		<password>password-application</password>
		<passwordHelp>https://www.fastmail.com/help/clients/apppassword.html</passwordHelp>
	</carddavProvider>
</clientConfig>
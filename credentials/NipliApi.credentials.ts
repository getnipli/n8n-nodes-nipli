import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, Icon, INodeProperties } from 'n8n-workflow';

export class NipliApi implements ICredentialType {
	name = 'nipliApi';

	displayName = 'Nipli API';

	documentationUrl = 'https://nipli.pl/en/api';

	icon: Icon = 'file:../nodes/Nipli/nipli.svg';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create a key at https://nipli.pl/app/api. The first key includes a free trial.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	// A search with no match is free, so testing the key costs nothing.
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.nipli.pl/api/v1',
			url: '/search',
			qs: { q: 'n8n-credential-check-zzqx' },
		},
	};
}

import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	INodeExecutionData,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const BASE_URL = 'https://api.nipli.pl/api/v1';

const show = (resource: string, operation: string[]) => ({ show: { resource: [resource], operation } });

const companyId = (operation: string[]): INodeProperties => ({
	displayName: 'Company',
	name: 'idOrSlug',
	type: 'string',
	required: true,
	default: '',
	placeholder: '0000028860',
	description: 'KRS number (10 digits), or the slug returned by Search',
	displayOptions: show('company', operation),
});

const limit = (resource: string, operation: string[], max = 100): INodeProperties => ({
	displayName: 'Limit',
	name: 'limit',
	type: 'number',
	typeOptions: { minValue: 1, maxValue: max },
	default: 50,
	description: 'Max number of results to return',
	displayOptions: show(resource, operation),
});

const language: INodeProperties = {
	displayName: 'Response Language',
	name: 'lang',
	type: 'options',
	options: [
		{ name: 'English Labels', value: 'en' },
		{ name: 'Polish', value: 'pl' },
	],
	default: 'en',
	description: 'Language of labels in the response. Register data (names, addresses) stays in Polish.',
	displayOptions: { hide: { resource: ['bulk'] } },
};

export class Nipli implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Nipli',
		name: 'nipli',
		icon: 'file:nipli.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Polish company data: KRS register, financial statements, people, events, grants and tenders',
		defaults: { name: 'Nipli' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'nipliApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Company', value: 'company' },
					{ name: 'Event', value: 'event' },
					{ name: 'Grant', value: 'grant' },
					{ name: 'Person', value: 'person' },
					{ name: 'Tender', value: 'tender' },
				],
				default: 'company',
			},

			// ── Company ──────────────────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['company'] } },
				options: [
					{ name: 'Find by Filters', value: 'find', action: 'Find companies by filters', description: 'Filter by industry, region, revenue and more' },
					{ name: 'Get', value: 'get', action: 'Get a company profile', description: 'Register data, board, shareholders, Nipli Score' },
					{ name: 'Get Beneficial Owners', value: 'ubo', action: 'Get beneficial owners of a company' },
					{ name: 'Get by NIP', value: 'byNip', action: 'Get invoice data by NIP', description: 'Name, address and VAT status for an invoice' },
					{ name: 'Get Emails', value: 'emails', action: 'Get email addresses of a company' },
					{ name: 'Get Events', value: 'events', action: 'Get registry events of a company' },
					{ name: 'Get Financials', value: 'financials', action: 'Get financial statements of a company' },
					{ name: 'Get People', value: 'persons', action: 'Get people linked to a company' },
					{ name: 'Get Phones', value: 'phones', action: 'Get phone numbers of a company' },
					{ name: 'Get Website Data', value: 'web', action: 'Get website data of a company' },
					{ name: 'Search', value: 'search', action: 'Search companies by name or number', description: 'By name, NIP, KRS or REGON' },
				],
				default: 'search',
			},
			{
				displayName: 'Query',
				name: 'query',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'orlen',
				description: 'Company name, NIP, KRS or REGON',
				displayOptions: show('company', ['search']),
			},
			companyId(['get', 'financials', 'web', 'emails', 'phones', 'ubo']),
			{
				displayName: 'KRS Number',
				name: 'krs',
				type: 'string',
				required: true,
				default: '',
				placeholder: '0000028860',
				displayOptions: show('company', ['persons', 'events']),
			},
			{
				displayName: 'NIP',
				name: 'nip',
				type: 'string',
				required: true,
				default: '',
				placeholder: '7740001454',
				displayOptions: show('company', ['byNip']),
			},
			limit('company', ['events'], 500),
			{
				displayName: 'Fetch Data',
				name: 'confirm',
				type: 'boolean',
				default: false,
				description: 'Whether to fetch the companies. Off returns a free estimate (number of matches and cost); on bills 2 tokens per returned company.',
				displayOptions: show('company', ['find']),
			},
			limit('company', ['find']),
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: show('company', ['find']),
				options: [
					{ displayName: 'Active Only', name: 'active', type: 'boolean', default: true },
					{ displayName: 'City', name: 'city', type: 'string', default: '' },
					{ displayName: 'Has E-Mail', name: 'email', type: 'boolean', default: true },
					{ displayName: 'Has Phone', name: 'tel', type: 'boolean', default: true },
					{ displayName: 'Has Website', name: 'www', type: 'boolean', default: true },
					{ displayName: 'Max Revenue (PLN)', name: 'revMax', type: 'number', default: 0 },
					{ displayName: 'Min Net Profit (PLN)', name: 'netMin', type: 'number', default: 0 },
					{ displayName: 'Min Revenue (PLN)', name: 'revMin', type: 'number', default: 0 },
					{ displayName: 'Name Contains', name: 'q', type: 'string', default: '' },
					{ displayName: 'PKD Codes', name: 'pkd', type: 'string', default: '', placeholder: '62.01.Z', description: 'Industry codes, comma-separated' },
					{ displayName: 'Registered From', name: 'reg_od', type: 'string', default: '', placeholder: '2026-01-01' },
					{ displayName: 'Registered To', name: 'reg_do', type: 'string', default: '', placeholder: '2026-12-31' },
					{ displayName: 'VAT Payers Only', name: 'vat', type: 'boolean', default: true },
					{ displayName: 'Voivodeship', name: 'woj', type: 'string', default: '', placeholder: 'mazowieckie' },
				],
			},

			// ── Person ───────────────────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['person'] } },
				options: [
					{ name: 'Get', value: 'get', action: 'Get a person profile', description: 'All companies and roles of a person' },
					{ name: 'Get Relations', value: 'relations', action: 'Get relations of a person', description: 'People who sit in the same companies' },
					{ name: 'Search', value: 'search', action: 'Search people listed in KRS' },
				],
				default: 'search',
			},
			{
				displayName: 'Name',
				name: 'query',
				type: 'string',
				required: true,
				default: '',
				description: 'First name, surname or both (at least 3 characters)',
				displayOptions: show('person', ['search']),
			},
			limit('person', ['search']),
			{
				displayName: 'Person Slug',
				name: 'slug',
				type: 'string',
				required: true,
				default: '',
				description: 'The slug returned by Search',
				displayOptions: show('person', ['get', 'relations']),
			},

			// ── Event ────────────────────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['event'] } },
				options: [{ name: 'Search', value: 'search', action: 'Search registry events', description: 'Board, capital, address changes, registrations, restructurings' }],
				default: 'search',
			},
			limit('event', ['search']),
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: show('event', ['search']),
				options: [
					{ displayName: 'Date From', name: 'from', type: 'string', default: '', placeholder: '2026-12-01' },
					{ displayName: 'Date To', name: 'to', type: 'string', default: '', placeholder: '2026-12-31' },
					{ displayName: 'PKD Codes', name: 'pkd', type: 'string', default: '', description: 'Industry codes, comma-separated' },
					{
						displayName: 'Type',
						name: 'type',
						type: 'options',
						default: 'board_change',
						options: [
							{ name: 'Address Change', value: 'address_change' },
							{ name: 'Arrears', value: 'arrears' },
							{ name: 'Board Change', value: 'board_change' },
							{ name: 'Capital Change', value: 'capital_change' },
							{ name: 'Data Change', value: 'data_change' },
							{ name: 'Financial Filing', value: 'financial_filing' },
							{ name: 'PKD Change', value: 'pkd_change' },
							{ name: 'Registration', value: 'registration' },
							{ name: 'Restructuring', value: 'restructuring' },
						],
					},
					{ displayName: 'Voivodeship', name: 'woj', type: 'string', default: '' },
				],
			},

			// ── Grant ────────────────────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['grant'] } },
				options: [{ name: 'Search', value: 'search', action: 'Search EU funded projects' }],
				default: 'search',
			},
			limit('grant', ['search']),
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: show('grant', ['search']),
				options: [
					{ displayName: 'Min Value (PLN)', name: 'minValue', type: 'number', default: 0 },
					{ displayName: 'PKD Codes', name: 'pkd', type: 'string', default: '' },
					{ displayName: 'Programme', name: 'program', type: 'string', default: '' },
					{ displayName: 'Query', name: 'q', type: 'string', default: '', description: 'Beneficiary name or project title' },
					{ displayName: 'Start From', name: 'from', type: 'string', default: '', placeholder: '2025-01-01' },
					{ displayName: 'Start To', name: 'to', type: 'string', default: '' },
					{ displayName: 'Voivodeship', name: 'woj', type: 'string', default: '' },
				],
			},

			// ── Tender ───────────────────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['tender'] } },
				options: [{ name: 'Search', value: 'search', action: 'Search public tenders', description: 'Notices from the Polish Public Procurement Bulletin (BZP)' }],
				default: 'search',
			},
			limit('tender', ['search']),
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: show('tender', ['search']),
				options: [
					{ displayName: 'Buyer NIP', name: 'nip', type: 'string', default: '' },
					{ displayName: 'Buyer Voivodeship', name: 'province', type: 'string', default: '' },
					{ displayName: 'CPV Code', name: 'cpv', type: 'string', default: '', placeholder: '45000000' },
					{ displayName: 'Published From', name: 'from', type: 'string', default: '' },
					{ displayName: 'Published To', name: 'to', type: 'string', default: '' },
					{ displayName: 'Query', name: 'q', type: 'string', default: '', description: 'Contract subject or buyer name' },
				],
			},

			language,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const lang = this.getNodeParameter('lang', i, 'en') as string;
				const p = (name: string) => encodeURIComponent(String(this.getNodeParameter(name, i)).trim());
				const filters = () => {
					const f = this.getNodeParameter('filters', i, {}) as IDataObject;
					return Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v !== 0 && v !== undefined));
				};

				let path = '';
				let qs: IDataObject = {};
				const method: IHttpRequestMethods = 'GET';

				if (resource === 'company') {
					if (operation === 'search') { path = '/search'; qs = { q: this.getNodeParameter('query', i) }; }
					else if (operation === 'get') path = `/companies/${p('idOrSlug')}`;
					else if (operation === 'byNip') path = `/companies/by-nip/${p('nip')}`;
					else if (operation === 'financials') path = `/companies/${p('idOrSlug')}/financials`;
					else if (operation === 'web') path = `/companies/${p('idOrSlug')}/web`;
					else if (operation === 'emails') path = `/companies/${p('idOrSlug')}/emails`;
					else if (operation === 'phones') path = `/companies/${p('idOrSlug')}/phones`;
					else if (operation === 'ubo') path = `/companies/${p('idOrSlug')}/ubo`;
					else if (operation === 'persons') path = `/persons/company/${p('krs')}`;
					else if (operation === 'events') { path = `/events/company/${p('krs')}`; qs = { limit: this.getNodeParameter('limit', i) }; }
					else if (operation === 'find') {
						path = '/company-search';
						const confirm = this.getNodeParameter('confirm', i) as boolean;
						qs = { ...filters(), ...(confirm ? { limit: this.getNodeParameter('limit', i) } : { estimate: true }) };
					}
				} else if (resource === 'person') {
					if (operation === 'search') { path = '/persons'; qs = { q: this.getNodeParameter('query', i), limit: this.getNodeParameter('limit', i) }; }
					else if (operation === 'get') path = `/persons/${p('slug')}`;
					else if (operation === 'relations') path = `/persons/${p('slug')}/relations`;
				} else if (resource === 'event') {
					path = '/events'; qs = { ...filters(), limit: this.getNodeParameter('limit', i) };
				} else if (resource === 'grant') {
					path = '/grants'; qs = { ...filters(), limit: this.getNodeParameter('limit', i) };
				} else if (resource === 'tender') {
					path = '/tenders'; qs = { ...filters(), limit: this.getNodeParameter('limit', i) };
				}

				if (!path) throw new NodeOperationError(this.getNode(), `Unsupported operation: ${resource}.${operation}`, { itemIndex: i });
				if (lang === 'en') qs.lang = 'en';

				const response = (await this.helpers.httpRequestWithAuthentication.call(this, 'nipliApi', {
					method,
					baseURL: BASE_URL,
					url: path,
					qs,
					json: true,
				})) as IDataObject;

				const executionData = this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(response), { itemData: { item: i } });
				out.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError) throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				throw new NodeApiError(this.getNode(), error as never, { itemIndex: i });
			}
		}

		return [out];
	}
}

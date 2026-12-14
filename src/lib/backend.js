import { createClient } from '@aws-amplifygen3/backend-client-js';

const url = import.meta.env.AMPLIFY_BACKEND_URL;
const publishableKey = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

export const backend = url && publishableKey ? createClient(url, publishableKey) : null;

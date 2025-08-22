import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import profileSchema from '../Profile.schema.json' assert { type: 'json' };

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

export const validateProfile = ajv.compile(profileSchema as any);

export type Sex = 'female' | 'male' | 'intersex' | 'unknown' | 'prefer_not_to_say';
export type Member = { id: string; name: string; dob: string; sex: Sex };

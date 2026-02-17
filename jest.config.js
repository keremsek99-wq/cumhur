/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/engine/__tests__'],
    transform: {
        '^.+\\.tsx?$': ['ts-jest', {
            tsconfig: {
                strict: true,
                esModuleInterop: true,
                resolveJsonModule: true,
                moduleResolution: 'node',
            },
        }],
    },
    moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
};

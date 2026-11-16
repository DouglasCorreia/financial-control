module.exports = {
  testEnvironment: "jsdom",
  testMatch: ["<rootDir>/src/**/*.test.ts?(x)"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: {
          lib: ["ES2023", "DOM"],
          module: "CommonJS",
          moduleResolution: "Node",
          types: ["jest", "vite/client"],
          jsx: "react-jsx",
          verbatimModuleSyntax: false,
        },
      },
    ],
  },
};

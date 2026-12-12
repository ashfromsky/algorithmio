export interface paths {
    "/api/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["health_api_health_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/algorithms": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_algorithms_api_algorithms_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["compare_api_compare_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/comparisons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["create_comparison_api_comparisons_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/comparisons/{comparison_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["get_comparison_api_comparisons__comparison_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me/comparisons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_my_comparisons_api_me_comparisons_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/github": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["github_login_api_auth_github_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/github/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["github_callback_api_auth_github_callback_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["auth_me_api_auth_me_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["auth_logout_api_auth_logout_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        AlgorithmCatalogItem: {
            id: string;
            name: string;
            category: string;
            complexity: components["schemas"]["ComplexityInfo"];
            description: string;
            upstream: components["schemas"]["UpstreamInfo"];
            implemented_languages?: string[];
            tested_languages?: string[];
            missing_languages?: string[];
            available: boolean;
            sources?: {
                [key: string]: components["schemas"]["AlgorithmSourceBundle"];
            };
        };
        AlgorithmSourceBundle: {
            filename: string;
            lines: string[];
            code_refs: {
                [key: string]: number;
            };
        };
        BenchmarkPoint: {
            algorithm: string;
            language: string;
            input_size: number;
            duration_ms: number;
            min_ms: number;
            avg_ms: number;
            max_ms: number;
            ops_per_sec: number;
            comparisons: number;
            swaps: number;
        };
        CatalogResponse: {
            schema_version: number;
            synced_at?: string | null;
            categories?: string[];
            languages?: components["schemas"]["LanguageInfo"][];
            algorithms?: components["schemas"]["AlgorithmCatalogItem"][];
        };
        CompareOptions: {
            target?: number | null;
            search_scenario: "found" | "not_found";
        };
        CompareRequest: {
            values?: number[] | null;
            array_size: number;
            distribution: "random" | "reversed" | "nearly-sorted" | "sorted";
            seed: number;
            algorithms: string[];
            languages?: string[] | null;
            language: string;
            runs?: components["schemas"]["RunTarget"][] | null;
            include_trace: boolean;
            include_benchmark: boolean;
            benchmark_mode: "algorithm" | "language";
            benchmark_language: string;
            benchmark_algorithm?: string | null;
            benchmark_algorithms?: string[] | null;
            benchmark_languages?: string[] | null;
            benchmark_sizes?: number[] | null;
            options?: components["schemas"]["CompareOptions"];
        };
        CompareResponse: {
            seed: number;
            distribution: "random" | "reversed" | "nearly-sorted" | "sorted";
            input_values?: number[];
            target?: number | null;
            search_scenario?: ("found" | "not_found") | null;
            benchmark_mode: "algorithm" | "language";
            runs: components["schemas"]["RunResult"][];
            benchmarks: components["schemas"]["BenchmarkPoint"][];
        };
        ComparisonHistoryResponse: {
            items: components["schemas"]["ComparisonRecord"][];
        };
        ComparisonRecord: {
            id: string;
            user_id?: string | null;
            config: {
                [key: string]: unknown;
            };
            summary: {
                [key: string]: unknown;
            };
            created_at: string;
            share_path: string;
        };
        ComplexityInfo: {
            best: string;
            average: string;
            worst: string;
            space: string;
            display: string;
        };
        CreateComparisonRequest: {
            config: {
                [key: string]: unknown;
            };
            summary?: {
                [key: string]: unknown;
            } | null;
        };
        HTTPValidationError: {
            detail?: components["schemas"]["ValidationError"][];
        };
        LanguageInfo: {
            id: string;
            label: string;
            filename: string;
        };
        LogoutResponse: {
            ok: boolean;
        };
        RunResult: {
            algorithm: string;
            language: string;
            category: string;
            duration_ms: number;
            result: number[];
            comparisons: number;
            swaps: number;
            target?: number | null;
            filename: string;
            code_lines?: string[];
            trace?: components["schemas"]["TraceStep"][];
        };
        RunTarget: {
            algorithm: string;
            language: string;
        };
        TraceStep: {
            sequence: number;
            operation: string;
            code_ref: string;
            line: number;
            indices?: number[];
            value?: number | null;
        };
        UpstreamInfo: {
            source: string;
            article_path?: string | null;
            commit_sha?: string | null;
            repo_url?: string | null;
            source_url?: string | null;
            canonical_url?: string | null;
            license?: string | null;
            license_url?: string | null;
            note?: string | null;
        };
        UserResponse: {
            id: string;
            github_id: number;
            username: string;
            display_name?: string | null;
            avatar_url?: string | null;
            created_at: string;
        };
        ValidationError: {
            loc: (string | number)[];
            msg: string;
            type: string;
            input?: unknown;
            ctx?: Record<string, never>;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    health_api_health_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: string;
                    };
                };
            };
        };
    };
    list_algorithms_api_algorithms_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CatalogResponse"];
                };
            };
        };
    };
    compare_api_compare_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CompareRequest"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompareResponse"];
                };
            };
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_comparison_api_comparisons_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateComparisonRequest"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ComparisonRecord"];
                };
            };
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_comparison_api_comparisons__comparison_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                comparison_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ComparisonRecord"];
                };
            };
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_my_comparisons_api_me_comparisons_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ComparisonHistoryResponse"];
                };
            };
        };
    };
    github_login_api_auth_github_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    github_callback_api_auth_github_callback_get: {
        parameters: {
            query: {
                code: string;
                state: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    auth_me_api_auth_me_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponse"];
                };
            };
        };
    };
    auth_logout_api_auth_logout_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogoutResponse"];
                };
            };
        };
    };
}

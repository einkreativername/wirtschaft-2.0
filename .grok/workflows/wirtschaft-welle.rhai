let meta = #{
    name: "wirtschaft-welle",
    description: "Continue the next unchecked WIRtschaft 2.0 wave task from docs/superpowers/plans, implement it, then typecheck/test.",
    when_to_use: "User says weiter, nächste Welle, continue-wave in wirtschaft-2.0",
    phases: [
        #{ title: "Pick", detail: "next unchecked plan checkbox" },
        #{ title: "Implement", detail: "one unit only" },
        #{ title: "Verify", detail: "typecheck + targeted tests" },
    ],
};

let pick_schema = #{
    "type": "object", "required": ["found", "unit", "plan_path"],
    "properties": #{
        "found": #{ "type": "boolean" },
        "unit": #{ "type": "string" },
        "plan_path": #{ "type": "string" },
    },
};
let impl_schema = #{
    "type": "object", "required": ["done", "summary"],
    "properties": #{
        "done": #{ "type": "boolean" },
        "summary": #{ "type": "string" },
    },
};
let verify_schema = #{
    "type": "object", "required": ["ok", "notes"],
    "properties": #{
        "ok": #{ "type": "boolean" },
        "notes": #{ "type": "string" },
    },
};

let want = if args == () { "" } else if args.wave == () { "" } else { args.wave };

phase("Pick");
let pick_prompt = "You are picking the next WIRtschaft 2.0 work unit. Use read_file, grep, and run_terminal_command.";
pick_prompt += " Read AGENTS.md. Run git status -sb and git log -8 --oneline.";
pick_prompt += " Scan docs/superpowers/plans/ for the first unchecked markdown checkbox (- [ ]). Ignore files ending in .old.";
if want != "" {
    pick_prompt += " Restrict to wave/path: ";
    pick_prompt += want;
    pick_prompt += ".";
}
pick_prompt += " If the tree is dirty, still pick only if the dirty files belong to that same unit; otherwise set found=false and explain in unit.";
pick_prompt += " Return found=true only with a concrete unit sentence and the plan_path you read. found=false if nothing is left.";

let pick = agent(pick_prompt, #{
    label: "pick-wave",
    capability_mode: "read-only",
    output_schema: pick_schema,
});
if pick == () || !pick.success || pick.output == () || pick.output.found != true {
    complete(#{ summary: "No open wave unit (or pick failed)", unit: "" });
}

phase("Implement");
let impl_prompt = "Implement exactly this WIRtschaft 2.0 unit and nothing else: ";
impl_prompt += pick.output.unit;
impl_prompt += " Plan file: ";
impl_prompt += pick.output.plan_path;
impl_prompt += " Follow AGENTS.md capability order (shared -> server -> webapp -> docs).";
impl_prompt += " Do not commit. Do not deploy. Do not start the next checkbox.";
impl_prompt += " Return done=true if the unit is implemented, with a short summary.";

let impl = agent(impl_prompt, #{
    label: "impl-wave",
    capability_mode: "all",
    output_schema: impl_schema,
});
if impl == () || !impl.success || impl.output == () || impl.output.done != true {
    complete(#{
        summary: "Implement did not finish",
        unit: pick.output.unit,
        plan_path: pick.output.plan_path,
    });
}

phase("Verify");
let ver_prompt = "Verify the unit just implemented: ";
ver_prompt += pick.output.unit;
ver_prompt += " Run from repo root: pnpm typecheck. Then run the most targeted pnpm test for the touched package (see AGENTS.md).";
ver_prompt += " Do not fix new scope. Return ok=true only if those commands succeeded. Put command evidence in notes.";

let ver = agent(ver_prompt, #{
    label: "verify-wave",
    capability_mode: "execute",
    output_schema: verify_schema,
});
if ver == () || !ver.success || ver.output == () || ver.output.ok != true {
    complete(#{
        summary: "Implemented but verify failed",
        unit: pick.output.unit,
        plan_path: pick.output.plan_path,
        impl: impl.output.summary,
    });
}

complete(#{
    summary: impl.output.summary,
    unit: pick.output.unit,
    plan_path: pick.output.plan_path,
    verified: true,
});

"""Read the pinned suite registry without importing its training dependencies."""
import ast
from pathlib import Path

suite = Path(__file__).resolve().parent.parent/'upstream/dm_control/dm_control/suite'
registry = ast.parse((suite/'__init__.py').read_text())
domains = [a.name for n in registry.body if isinstance(n, ast.ImportFrom)
           and n.module == 'dm_control.suite' for a in n.names]
tasks = {}
for domain in domains:
    module = ast.parse((suite/(domain+'.py')).read_text())
    for node in module.body:
        if isinstance(node, ast.FunctionDef):
            for dec in node.decorator_list:
                if isinstance(dec, ast.Call) and ast.unparse(dec.func)=='SUITE.add':
                    tasks[domain,node.name]=[ast.literal_eval(a) for a in dec.args]
    print(domain,', '.join(t for d,t in tasks if d==domain))
benchmarking=sum('benchmarking' in tags for tags in tasks.values())
print(len(domains),'domains,',len(tasks),'tasks,',benchmarking,'benchmarking,',len(tasks)-benchmarking,'extra')

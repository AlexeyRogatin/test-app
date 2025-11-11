const fs = require('fs');
const path = require('path');

class CodeAnalyzer {
    constructor(rootPath, options = {}) {
        this.rootPath = rootPath;
        this.ignoredDirs = options.ignoredDirs || ['node_modules', '.git', 'dist', 'build'];
        this.allowedExtensions = options.allowedExtensions || ['.js', '.ts', '.jsx', '.tsx'];
        this.includeFileList = options.includeFileList !== false; // Включить список файлов по умолчанию
        
        this.results = {
            totalFiles: 0,
            totalClasses: 0,
            totalFunctions: 0,
            totalImports: 0,
            files: [],
            fileTree: {},
            fileList: []
        };
    }

    analyze() {
        console.log('Analyzing project structure...');
        this.results.fileTree = this.buildFileTree(this.rootPath);
        this.processDirectory(this.rootPath);
        this.generateReport();
    }

    shouldIgnoreDirectory(dirName) {
        return this.ignoredDirs.includes(dirName);
    }

    buildFileTree(dirPath, tree = {}, currentDepth = 0, maxDepth = 5) {
        if (currentDepth > maxDepth) return tree;

        try {
            const items = fs.readdirSync(dirPath);
            const dirName = path.basename(dirPath);

            for (const item of items) {
                const fullPath = path.join(dirPath, item);
                const stat = fs.statSync(fullPath);
                const relativePath = path.relative(this.rootPath, fullPath);

                if (stat.isDirectory()) {
                    if (!this.shouldIgnoreDirectory(item)) {
                        tree[item] = this.buildFileTree(fullPath, {}, currentDepth + 1, maxDepth);
                    }
                } else {
                    // Добавляем файл в дерево
                    if (!tree['files']) {
                        tree['files'] = [];
                    }
                    tree['files'].push(item);
                    
                    // Добавляем в общий список файлов
                    this.results.fileList.push({
                        name: item,
                        path: relativePath,
                        type: path.extname(item)
                    });
                }
            }
        } catch (error) {
            console.error(`Error building file tree for ${dirPath}:`, error);
        }

        return tree;
    }

    processDirectory(dirPath) {
        try {
            const items = fs.readdirSync(dirPath);

            for (const item of items) {
                const fullPath = path.join(dirPath, item);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    if (!this.shouldIgnoreDirectory(item)) {
                        this.processDirectory(fullPath);
                    }
                } else {
                    const ext = path.extname(item);
                    if (this.allowedExtensions.includes(ext)) {
                        this.analyzeFile(fullPath);
                    }
                }
            }
        } catch (error) {
            console.error(`Error reading directory ${dirPath}:`, error);
        }
    }

    analyzeFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const relativePath = path.relative(this.rootPath, filePath);
            const dirName = path.dirname(relativePath);
            const fileName = path.basename(filePath);
            const ext = path.extname(filePath);

            // Анализируем содержимое файла
            const imports = this.extractImports(content, ext);
            const classes = this.extractClasses(content);
            const functions = this.extractFunctions(content);
            const methods = this.extractMethods(content);
            const exports = this.extractExports(content);
            const constants = this.extractConstants(content);
            const interfaces = ext === '.ts' || ext === '.tsx' ? this.extractInterfaces(content) : [];
            const types = ext === '.ts' || ext === '.tsx' ? this.extractTypes(content) : [];

            // Объединяем функции и методы
            const allFunctions = [...functions, ...methods];

            // Сохраняем результаты
            const fileAnalysis = {
                directory: dirName,
                name: fileName,
                path: relativePath,
                extension: ext,
                imports: imports,
                classes: classes,
                functions: allFunctions,
                constants: constants,
                exports: exports,
                interfaces: interfaces,
                types: types
            };

            // Добавляем в общие результаты
            this.results.files.push(fileAnalysis);
            this.results.totalFiles++;
            this.results.totalImports += imports.length;
            this.results.totalClasses += classes.length;
            this.results.totalFunctions += allFunctions.length;

        } catch (error) {
            console.error(`Error analyzing file ${filePath}:`, error);
        }
    }

    extractImports(content, ext) {
        const importRegex = /import\s+(?:(?:\{([^}]+)\}|([^;]+))\s+from\s+)?['"]([^'"]+)['"]|import\s+([^;]+)/g;
        const imports = [];
        let match;

        while ((match = importRegex.exec(content)) !== null) {
            const importsList = match[1] || match[2] || match[4];
            const fromModule = match[3] || '';

            if (importsList) {
                importsList.split(',').forEach(imp => {
                    const cleanImp = imp.trim().replace(/\s+as\s+.+$/, '');
                    if (cleanImp && !cleanImp.startsWith('//')) {
                        imports.push({
                            name: cleanImp,
                            from: fromModule
                        });
                    }
                });
            } else if (fromModule) {
                // Для импортов без указания конкретных имен
                imports.push({
                    name: '*',
                    from: fromModule
                });
            }
        }

        // Для TypeScript: импорты типа import type
        const typeImportRegex = /import\s+type\s+(?:\{([^}]+)\}|([^;]+))\s+from\s+['"]([^'"]+)['"]/g;
        while ((match = typeImportRegex.exec(content)) !== null) {
            const importsList = match[1] || match[2];
            const fromModule = match[3];

            if (importsList) {
                importsList.split(',').forEach(imp => {
                    const cleanImp = imp.trim();
                    if (cleanImp && !cleanImp.startsWith('//')) {
                        imports.push({
                            name: cleanImp + ' (type)',
                            from: fromModule
                        });
                    }
                });
            }
        }

        return imports;
    }

    extractClasses(content) {
        const classRegex = /(?:export\s+)?(?:default\s+)?class\s+([a-zA-Z_$][a-zA-Z0-9_$]*)(?:\s+extends|\s+implements|\s*\{)/g;
        const classes = [];
        let match;

        while ((match = classRegex.exec(content)) !== null) {
            classes.push(match[1]);
        }

        return classes;
    }

    extractFunctions(content) {
        const cleanedContent = this.removeCommentsAndStrings(content);

        // Ищем ТОЛЬКО функции вне классов (не методы)
        const functionRegex = /(?:^|\s)(?:(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)|(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s+)?(?:\([^)]*\)|function)\s*(?:=>)?\s*\{)/gm;

        const functions = [];
        let match;

        while ((match = functionRegex.exec(cleanedContent)) !== null) {
            const funcName = match[1] || match[2];
            if (funcName && !this.isReservedWord(funcName)) {
                // Проверяем, что это не внутри класса
                const beforeMatch = cleanedContent.substring(0, match.index);
                const lastClassIndex = beforeMatch.lastIndexOf('class ');
                const lastBraceIndex = beforeMatch.lastIndexOf('}');

                // Если после последнего класса нет закрывающей скобки - значит мы внутри класса
                if (lastClassIndex === -1 || lastBraceIndex > lastClassIndex) {
                    functions.push(funcName);
                }
            }
        }

        return functions;
    }

    removeCommentsAndStrings(content) {
        return content
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/\/\/.*$/gm, '')
            .replace(/`[^`]*`/g, '``')
            .replace(/'[^']*'/g, "''")
            .replace(/"[^"]*"/g, '""');
    }

    isReservedWord(word) {
        const reserved = [
            'if', 'for', 'while', 'switch', 'catch', 'try', 'else', 'do', 'function',
            'class', 'return', 'break', 'continue', 'throw', 'var', 'let', 'const',
            'import', 'export', 'default', 'extends', 'static', 'async', 'await',
            'new', 'this', 'super', 'typeof', 'instanceof', 'void', 'delete',
            'in', 'of', 'with', 'yield', 'get', 'set', 'from', 'as'
        ];
        return reserved.includes(word);
    }

    extractMethods(content) {
        const methods = [];
        
        // Ищем методы в классах
        const methodRegex = /(?:public|private|protected|static)?\s*(\w+)\s*\([^)]*\)\s*\{/g;
        let methodMatch;

        while ((methodMatch = methodRegex.exec(content)) !== null) {
            const methodName = methodMatch[1];

            if (methodName !== 'constructor' &&
                !this.isReservedWord(methodName) &&
                methodName.length > 2) {
                methods.push(methodName);
            }
        }

        return methods;
    }

    extractConstants(content) {
        const constantRegex = /(?:export\s+)?const\s+([A-Z_][A-Z0-9_]*)\s*=/g;
        const constants = [];
        let match;

        while ((match = constantRegex.exec(content)) !== null) {
            const constantName = match[1];
            if (constantName) {
                constants.push(constantName);
            }
        }

        return constants;
    }

    extractExports(content) {
        const exportRegex = /export\s+(?:default\s+)?(?:class|function|const|let|var|async\s+function|interface|type)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)|export\s+\{\s*([a-zA-Z_$][a-zA-Z0-9_$]*)/g;
        const exports = [];
        let match;

        while ((match = exportRegex.exec(content)) !== null) {
            const exportName = match[1] || match[2];
            if (exportName) {
                exports.push(exportName);
            }
        }

        return exports;
    }

    // TypeScript специфичные методы
    extractInterfaces(content) {
        const interfaceRegex = /(?:export\s+)?interface\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g;
        const interfaces = [];
        let match;

        while ((match = interfaceRegex.exec(content)) !== null) {
            interfaces.push(match[1]);
        }

        return interfaces;
    }

    extractTypes(content) {
        const typeRegex = /(?:export\s+)?type\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=/g;
        const types = [];
        let match;

        while ((match = typeRegex.exec(content)) !== null) {
            types.push(match[1]);
        }

        return types;
    }

    generateTreeString(tree, indent = 0, prefix = '') {
        let treeStr = '';
        const spaces = '  '.repeat(indent);
        
        Object.keys(tree).forEach((key, index, array) => {
            const isLast = index === array.length - 1;
            const connector = isLast ? '└── ' : '├── ';
            
            if (key === 'files') {
                tree[key].forEach((file, fileIndex, fileArray) => {
                    const fileIsLast = fileIndex === fileArray.length - 1 && isLast;
                    const fileConnector = fileIsLast ? '└── ' : '├── ';
                    const fileSpaces = '  '.repeat(indent + 1);
                    treeStr += `${spaces}${fileConnector}${file}\n`;
                });
            } else {
                treeStr += `${spaces}${connector}${key}/\n`;
                treeStr += this.generateTreeString(tree[key], indent + 1);
            }
        });
        
        return treeStr;
    }

    generateReport() {
        const reportPath = path.join(this.rootPath, 'code_analysis_report.txt');
        let report = 'PROJECT STRUCTURE ANALYSIS\n';
        report += '=================================\n';
        report += `Date: ${new Date().toLocaleString()}\n`;
        report += `Root: ${this.rootPath}\n`;
        report += `Ignored directories: ${this.ignoredDirs.join(', ')}\n`;
        report += `Analyzed extensions: ${this.allowedExtensions.join(', ')}\n`;
        report += '=================================\n\n';

        // Древовидная структура проекта
        report += 'PROJECT TREE STRUCTURE:\n';
        report += '=================================\n';
        report += this.generateTreeString(this.results.fileTree);
        report += '\n';

        // Список всех файлов
        if (this.includeFileList) {
            report += 'ALL FILES:\n';
            report += '=================================\n';
            this.results.fileList.forEach(file => {
                report += `- ${file.path} (${file.type})\n`;
            });
            report += '\n';
        }

        // Детальный анализ файлов
        report += 'DETAILED CODE ANALYSIS:\n';
        report += '=================================\n\n';

        this.results.files.forEach(file => {
            report += `DIRECTORY: ${file.directory}\n`;
            report += `FILE: ${file.name}\n`;
            report += '----------------------------------------\n';

            report += 'IMPORTS:\n';
            if (file.imports.length > 0) {
                file.imports.forEach(imp => {
                    report += `  - ${imp.name} from '${imp.from}'\n`;
                });
            } else {
                report += '  - No imports\n';
            }
            report += '\n';

            report += 'CLASSES:\n';
            if (file.classes.length > 0) {
                file.classes.forEach(cls => {
                    report += `  - ${cls}\n`;
                });
            } else {
                report += '  - No classes\n';
            }
            report += '\n';

            if (file.interfaces && file.interfaces.length > 0) {
                report += 'INTERFACES:\n';
                file.interfaces.forEach(intf => {
                    report += `  - ${intf}\n`;
                });
                report += '\n';
            }

            if (file.types && file.types.length > 0) {
                report += 'TYPES:\n';
                file.types.forEach(type => {
                    report += `  - ${type}\n`;
                });
                report += '\n';
            }

            report += 'FUNCTIONS/METHODS:\n';
            if (file.functions.length > 0) {
                file.functions.forEach(func => {
                    report += `  - ${func}()\n`;
                });
            } else {
                report += '  - No functions\n';
            }
            report += '\n';

            report += 'CONSTANTS:\n';
            if (file.constants.length > 0) {
                file.constants.forEach(constant => {
                    report += `  - ${constant}\n`;
                });
            } else {
                report += '  - No constants\n';
            }
            report += '\n';

            report += 'EXPORTS:\n';
            if (file.exports.length > 0) {
                file.exports.forEach(exp => {
                    report += `  - ${exp}\n`;
                });
            } else {
                report += '  - No exports\n';
            }
            report += '========================================\n\n';
        });

        report += 'SUMMARY:\n';
        report += '=================================\n';
        report += `Total files analyzed: ${this.results.totalFiles}\n`;
        report += `Total files in project: ${this.results.fileList.length}\n`;
        report += `Total classes: ${this.results.totalClasses}\n`;
        report += `Total functions: ${this.results.totalFunctions}\n`;
        report += `Total imports: ${this.results.totalImports}\n`;

        fs.writeFileSync(reportPath, report, 'utf8');
        console.log(`Analysis complete! Report saved to: ${reportPath}`);
    }
}

// Пример использования с разными настройками
const analyzer = new CodeAnalyzer(__dirname, {
    ignoredDirs: ['node_modules', '.git', 'dist', 'build', 'coverage'],
    allowedExtensions: ['.js', '.ts', '.jsx', '.tsx', '.html', '.css', '.json'],
    includeFileList: true
});

analyzer.analyze();

// Также можно использовать так:
/*
const analyzer2 = new CodeAnalyzer('/path/to/your/project', {
    ignoredDirs: ['node_modules', 'test', 'temp'],
    allowedExtensions: ['.js', '.ts'] // Только JS и TS файлы
});
analyzer2.analyze();
*/
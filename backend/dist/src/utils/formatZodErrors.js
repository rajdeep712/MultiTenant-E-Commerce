export const formatZodErrors = (error) => {
    const errors = {};
    for (const issue of error.issues) {
        const path = issue.path.join(".");
        if (!errors[path]) {
            errors[path] = issue.message;
        }
    }
    return errors;
};

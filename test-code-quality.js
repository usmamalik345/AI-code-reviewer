// Test file for Code Quality Analysis
// This file contains:
// - Duplicate functions
// - Complex code (high cyclomatic complexity)
// - Large functions (too many lines)

// DUPLICATE FUNCTION #1
function calculateTotal(items) {
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        total += items[i].price * items[i].quantity;
    }
    return total;
}

// DUPLICATE FUNCTION #2 (same as above)
function calculateTotal(items) {
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        total += items[i].price * items[i].quantity;
    }
    return total;
}

// DUPLICATE FUNCTION #3 (similar but with different variable names)
function computeSum(products) {
    let sum = 0;
    for (let j = 0; j < products.length; j++) {
        sum += products[j].price * products[j].quantity;
    }
    return sum;
}

// COMPLEX FUNCTION (High Cyclomatic Complexity)
function processUserData(user, settings, options, callback) {
    if (user === null || user === undefined) {
        return callback(new Error("User is required"));
    }

    if (settings && settings.validate) {
        if (user.email && user.email.includes("@")) {
            if (user.age && user.age > 18) {
                if (user.country === "US" || user.country === "CA") {
                    if (options && options.premium) {
                        if (user.subscription && user.subscription.active) {
                            if (user.payment && user.payment.valid) {
                                if (
                                    user.verified &&
                                    user.verified.email &&
                                    user.verified.phone
                                ) {
                                    return callback(null, {
                                        success: true,
                                        user: user,
                                    });
                                } else {
                                    if (user.verified && !user.verified.email) {
                                        return callback(
                                            new Error("Email not verified")
                                        );
                                    } else if (
                                        user.verified &&
                                        !user.verified.phone
                                    ) {
                                        return callback(
                                            new Error("Phone not verified")
                                        );
                                    } else {
                                        return callback(
                                            new Error("Not verified")
                                        );
                                    }
                                }
                            } else {
                                return callback(new Error("Payment invalid"));
                            }
                        } else {
                            return callback(new Error("Subscription inactive"));
                        }
                    } else {
                        if (user.country === "US") {
                            return callback(null, {
                                success: true,
                                user: user,
                                tier: "basic",
                            });
                        } else {
                            return callback(null, {
                                success: true,
                                user: user,
                                tier: "standard",
                            });
                        }
                    }
                } else {
                    return callback(new Error("Country not supported"));
                }
            } else {
                return callback(new Error("Age requirement not met"));
            }
        } else {
            return callback(new Error("Invalid email"));
        }
    } else {
        return callback(null, { success: true, user: user, validated: false });
    }
}

// LARGE FUNCTION (Too many lines - should be > 50 lines)
function handleComplexBusinessLogic(
    data,
    config,
    user,
    permissions,
    history,
    metadata
) {
    // Step 1: Validation
    if (!data) {
        throw new Error("Data is required");
    }
    if (!config) {
        throw new Error("Config is required");
    }
    if (!user) {
        throw new Error("User is required");
    }

    // Step 2: Initialize variables
    let result = {};
    let processedItems = [];
    let errors = [];
    let warnings = [];
    let stats = {
        total: 0,
        success: 0,
        failed: 0,
    };

    // Step 3: Process each item
    for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i];
        stats.total++;

        // Validate item
        if (!item.id) {
            errors.push(`Item ${i} missing ID`);
            stats.failed++;
            continue;
        }

        if (!item.name) {
            errors.push(`Item ${i} missing name`);
            stats.failed++;
            continue;
        }

        // Process item
        try {
            const processed = {
                id: item.id,
                name: item.name,
                value: item.value || 0,
                timestamp: new Date().toISOString(),
            };

            // Apply transformations
            if (config.transform) {
                processed.value = processed.value * config.multiplier || 1;
            }

            if (config.format) {
                processed.name = processed.name.toUpperCase();
            }

            // Check permissions
            if (permissions && permissions.canEdit) {
                processed.editable = true;
            } else {
                processed.editable = false;
            }

            // Add to history
            if (history) {
                history.push({
                    action: "processed",
                    itemId: item.id,
                    timestamp: new Date(),
                });
            }

            // Add metadata
            if (metadata) {
                processed.metadata = {
                    source: metadata.source || "unknown",
                    version: metadata.version || "1.0",
                };
            }

            processedItems.push(processed);
            stats.success++;
        } catch (error) {
            errors.push(`Error processing item ${i}: ${error.message}`);
            stats.failed++;
        }
    }

    // Step 4: Build result
    result = {
        items: processedItems,
        stats: stats,
        errors: errors,
        warnings: warnings,
        timestamp: new Date().toISOString(),
    };

    // Step 5: Final validation
    if (result.errors.length > 0) {
        warnings.push("Some items failed to process");
    }

    if (result.stats.success === 0) {
        throw new Error("No items were successfully processed");
    }

    return result;
}

// Another duplicate function (same logic, different name)
function processItems(
    productList,
    settings,
    currentUser,
    userPerms,
    logHistory,
    extraData
) {
    if (!productList) {
        throw new Error("Data is required");
    }
    if (!settings) {
        throw new Error("Config is required");
    }
    if (!currentUser) {
        throw new Error("User is required");
    }

    let output = {};
    let completedProducts = [];
    let errorList = [];
    let warningList = [];
    let statistics = {
        total: 0,
        success: 0,
        failed: 0,
    };

    for (let i = 0; i < productList.items.length; i++) {
        const product = productList.items[i];
        statistics.total++;

        if (!product.id) {
            errorList.push(`Item ${i} missing ID`);
            statistics.failed++;
            continue;
        }

        if (!product.name) {
            errorList.push(`Item ${i} missing name`);
            statistics.failed++;
            continue;
        }

        try {
            const processed = {
                id: product.id,
                name: product.name,
                value: product.value || 0,
                timestamp: new Date().toISOString(),
            };

            if (settings.transform) {
                processed.value = processed.value * settings.multiplier || 1;
            }

            if (settings.format) {
                processed.name = processed.name.toUpperCase();
            }

            if (userPerms && userPerms.canEdit) {
                processed.editable = true;
            } else {
                processed.editable = false;
            }

            if (logHistory) {
                logHistory.push({
                    action: "processed",
                    itemId: product.id,
                    timestamp: new Date(),
                });
            }

            if (extraData) {
                processed.metadata = {
                    source: extraData.source || "unknown",
                    version: extraData.version || "1.0",
                };
            }

            completedProducts.push(processed);
            statistics.success++;
        } catch (error) {
            errorList.push(`Error processing item ${i}: ${error.message}`);
            statistics.failed++;
        }
    }

    output = {
        items: completedProducts,
        stats: statistics,
        errors: errorList,
        warnings: warningList,
        timestamp: new Date().toISOString(),
    };

    if (output.errors.length > 0) {
        warningList.push("Some items failed to process");
    }

    if (output.stats.success === 0) {
        throw new Error("No items were successfully processed");
    }

    return output;
}

// Function with too many parameters (should warn)
function createReport(
    title,
    description,
    author,
    date,
    category,
    tags,
    format,
    includeCharts,
    includeTables,
    outputPath,
    emailRecipients
) {
    // Too many parameters - should suggest using an options object
    return {
        title: title,
        description: description,
        author: author,
        date: date,
        category: category,
        tags: tags,
        format: format,
        includeCharts: includeCharts,
        includeTables: includeTables,
        outputPath: outputPath,
        emailRecipients: emailRecipients,
    };
}

// Function with deep nesting (should warn)
function deeplyNestedFunction(data) {
    if (data) {
        if (data.user) {
            if (data.user.profile) {
                if (data.user.profile.settings) {
                    if (data.user.profile.settings.preferences) {
                        if (
                            data.user.profile.settings.preferences.notifications
                        ) {
                            if (
                                data.user.profile.settings.preferences
                                    .notifications.email
                            ) {
                                return data.user.profile.settings.preferences
                                    .notifications.email.enabled;
                            }
                        }
                    }
                }
            }
        }
    }
    return false;
}

module.exports = {
    calculateTotal,
    computeSum,
    processUserData,
    handleComplexBusinessLogic,
    processItems,
    createReport,
    deeplyNestedFunction,
};

export async function paginate(Model, filter, { page = 1, limit = 20, sort = {} } = {}) {
    const skip = (page - 1) * limit
    const total = await Model.countDocuments(filter)

    const data = await Model
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()   // plain JS objects — faster than Mongoose documents for reads

    return {
        data,
        pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / limit),
            hasNext: page * limit < total,
            hasPrev: page > 1,
        },
    }
}
//Checks if provided value represents public mode
//M = Mode value
function isPublic(M) {
    if (M == 0 || M == "Public" || M == "public") {
        return true;
    }
    else {
        return false;
    }
}

//Checks if provided value represents private mode
//M = Mode value
function isPrivate(M) {
    if (M == 1 || M == "Private" || M == "private") {
        return true;
    }
    else {
        return false;
    }
}

//Return varaible placed into an array if it isn't an array already
//A = Variable that may be an array
function TurnIntoArray(A) {
    if (!Array.isArray(A)) {
        return [A];
    }
    else {
        return A;
    }
}

//Checks if both provided arrays are equal
//A = Array a
//B = Array b
function ArraysEqual(A, B) {

    let equalStatus = true;

    if (A == undefined || B == undefined) {
        equalStatus = false;
    }
    else if (!Array.isArray(A) || !Array.isArray(B)) {
        equalStatus = false;
    }
    else if (A.length != B.length) {
        equalStatus = false;
    }
    else {
        for (let i = 0; i < A.length; i++) {
            if (!B.includes(A[i])) {
                equalStatus = false;
                break;
            }
        }
        for (let i = 0; i < B.length; i++) {
            if (!A.includes(B[i])) {
                equalStatus = false;
                break;
            }
        }
    }

    return equalStatus;
}

//Generates a random integer
//min = Minimum value
//max = Maximum value
function RandomNumber_Int(min, max) {
    let n = Math.ceil(min);
    let x = Math.floor(max);
    return Math.floor(Math.random() * (x - n + 1)) + n;
}

//Generates a random float
//min = Minimum value
//max = Maximum value
function RandomNumber_Float(min, max) {
    return Math.random() * (max - min) + min;
}

//Picks a random color (ex: rgb(1, 2, 3, 1.0))
function RandomColor() {
    return "rgb(" + RandomNumber_Int(0, 255) + ", " + RandomNumber_Int(0, 255) + ", " + RandomNumber_Int(0, 255) + ", 1.0)";
}

//Capitalizes the provided string
//S = String
function Capitalize(S) {
    if (!S) {
        return S;
    }
    else if (S.length > 1) {
        return S.charAt(0).toUpperCase() + str.slice(1);
    }
    else {
        return S.toUpperCase();
    }
}

//Wait function for frontend javascript
//ms = Miliseconds to wait (1000ms=1s)
const Wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

//Verifies that provided string is not undefined, null, or ""
//o = String to verifiy
function Exists_String(o) {
    if (o == undefined || o == null || o == "") {
        return false;
    }
    else {
        return true;
    }
}

//Checks if string is a valid integer
//S = String to check
function isStringInteger(S) {
    return Number.isInteger(Number(S));
}

//Checks if string is a valid double
//S = String to check
function isStringDouble(S) {
    if (S.includes(".")) {
        return Number.isFinite(Number(S));
    }
    return false;
}

//Converts Json into a 2d array with both values and their labels
//j = JSON of labels connected to values
function Convert_JSON_LabelLinks_TO_Array(j) {
    let traits = [];
    Object.entries(j).forEach(([label, value]) => {
        traits.push([label, value]);
    });
    return traits;
}

export {
    isPublic, isPrivate,
    TurnIntoArray, Wait, RandomNumber_Int, RandomNumber_Float, RandomColor, Capitalize,
    ArraysEqual, Exists_String, Convert_JSON_LabelLinks_TO_Array, isStringInteger, isStringDouble
};
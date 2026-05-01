import fs from 'fs';
import { imageSize } from 'image-size';
import type { idField } from './types.ts';

/** UptimeRobot monitor group ids: non-negative, finite number (string or number). */
export function validateGroupId(groupId: idField): void {
  const n = typeof groupId === 'number' ? groupId : Number(groupId);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`Invalid groupId: ${groupId}. Must be a non-negative numeric id.`);
  }
}

// Validate images for PSP creation/updates
export function validateImageFile(filePath: string, fieldName: string): void {
  if (!fs.existsSync(filePath)) throw new Error(`File not found for ${fieldName}: ${filePath}`);

  // Check file size
  const stats = fs.statSync(filePath);
  const MAX_KB = 150;
  const MAX_BYTES = MAX_KB * 1024;
  if (stats.size > MAX_BYTES) {
    throw new Error(`${fieldName} file size too large (${(stats.size / 1024).toFixed(2)} KB). Max is ${MAX_KB}KB`);
  }

  // Check image dimensions and format
  try {
    const fileBuffer = fs.readFileSync(filePath);
    const dimensions = imageSize(fileBuffer);

    // Check Format
    const VALID_FORMATS = ['jpg', 'jpeg', 'png'];
    if (!dimensions.type || !VALID_FORMATS.includes(dimensions.type)) {
      throw new Error(`Invalid ${fieldName} format: ${dimensions.type}. Allowed: ${VALID_FORMATS.join(', ')}`);
    }

    // Check width
    const width = dimensions.width || 0;
    const MIN_WIDTH = 20;
    const MAX_WIDTH = 400;
    if (width < MIN_WIDTH || width > MAX_WIDTH) {
      throw new Error(`Invalid ${fieldName} width: ${width}px. Must be between ${MIN_WIDTH}px and ${MAX_WIDTH}px`);
    }

    // Check height
    const height = dimensions.height || 0;
    const MIN_HEIGHT = 10;
    const MAX_HEIGHT = 200;
    if (height < MIN_HEIGHT || height > MAX_HEIGHT) {
      throw new Error(`Invalid ${fieldName} height: ${height}px. Must be between ${MIN_HEIGHT}px and ${MAX_HEIGHT}px`);
    }
  } catch (error: any) {
    if (error.message.includes('Invalid')) throw error; // Re-throw our errors
    throw new Error(`Could not read image dimensions for ${fieldName}: ${error.message}`);
  }
}

export function enforceFormat(value: any, formatType: string): any {
  // Check if the value enterred for a field conforms to its designated type. Convert if needed.
  if (value == null || value == '') { // Should work for null, undefined, and blank strings
    return "";
  }
  
  switch (formatType) {
    case "json": // Process just as we do a string
    case "string":
      return String(value).trim();

    case "boolean (string)":
    case "boolean":
      // Clean input, check against map
      const boolValToCheck = String(value).toLowerCase().trim();
      const boolMap = new Map([["true", true], ["false", false]]);

      if (!boolMap.has(boolValToCheck)) {
        throw new Error(`Unrecognized value for boolean type: ${value}.`);
      }

      const boolReturnVal = boolMap.get(boolValToCheck)!;
      return formatType === "boolean (string)" ? String(boolReturnVal) : boolReturnVal;

    case "int (string)":
    case "int":
      // Clean the string: remove commas, trim whitespace
      const cleanedValue = String(value).replace(/,/g, '').trim()

      // Check if cleaned value is valid number format
      if (!/^-?\d+(\.\d+)?$/.test(cleanedValue)) {
        throw new Error(`Unrecognized value for integer type: ${value}.`);
      }

      // Accept floats, but truncate the number
      const floatVal = parseFloat(cleanedValue);
      const intReturnVal = Math.trunc(floatVal);

      // Return based on the original format type
      return formatType === "int (string)" ? String(intReturnVal) : intReturnVal;

    case "datetime": // Returns a string
      const dateStr = String(value).trim();
      const isoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/; // ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)

      // Check for valid date format
      if (!isoDateRegex.test(dateStr)) {
        throw new Error(`Invalid datetime format. Expected YYYY-MM-DDTHH:mm:ssZ, got ${value}`);
      }

      // Check for valid datetime value
      const parsedDate = new Date(dateStr)
      if (isNaN(parsedDate.getTime())) {
        throw new Error(`Invalid datetime value: ${value}.`);
      }

      return dateStr;

    default:
      // Check for array type (including string variants)
      const arrayTypeMatch = formatType.match(/^array\[(.+?)\](\s*\(string\))?$/);
      if (arrayTypeMatch) {
        const elementType = arrayTypeMatch[1];
        if (!elementType) throw new Error(`Invalid array type format: ${formatType}`);
        const isStringReturn = !!arrayTypeMatch[2]; // Check if string return

        // Ensure the value is actually an array
        let arrayValue: any[];
        if (!Array.isArray(value)) {
          const stringValue = String(value);

          // Check for comma separators
          if (stringValue.includes(',')) {
            arrayValue = stringValue.split(',').map(item => item.trim());
          }
          else {
            arrayValue = [value]; // Wrap single value in array
          }
        } else {
          arrayValue = value;
        }

        // Recursively validate each element
        const processedArray = arrayValue.map((element, index) => {
          try {
            return enforceFormat(element, elementType);
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Array element at index ${index} invalid: ${errorMessage}`);
          }
        })

        // Return based on format type
        if (isStringReturn) {
          return formatArrayAsString(processedArray, elementType);
        } else {
          return processedArray;
        }
      }

      // Did not match any designated type
      throw new Error(`Specified type is not defined: ${formatType}.`);
  }
}

export function validateString(
  value: string | undefined, 
  fieldName: string, 
  maxLength?: number, 
  required: boolean = false, 
  minLength?: number
): void {
  if (required && !value) throw new Error(`${fieldName} is required`);

  if (value) {
    if (minLength && value.length < minLength)
      throw new Error(`${fieldName} must be at least ${minLength} characters`);
    if (maxLength && value.length > maxLength)
      throw new Error(`${fieldName} cannot exceed ${maxLength} characters`);
  }
}

export function validateUrl(url: string | undefined, fieldName: string, maxLength: number, required: boolean = false): void {
  if (required && !url) throw new Error(`${fieldName} is required`);

  if (url) {
    if (url.length > maxLength) throw new Error(`${fieldName} cannot exceed ${maxLength} characters`);

    try {
      new URL(url);
    }
    catch {
      throw new Error(`${fieldName} must be a valid URL`);
    }
  }
}

function formatArrayAsString(array: any[], elementType?: string): string {
  const stringReturnTypes = ['string', 'json', 'datetime'];
  const shouldHaveQuotes = elementType ? 
    (stringReturnTypes.includes(elementType) || elementType.includes('(string)')) :
    true; // Default to quotes for enforceOptions since it deals with strings

  const formattedElements = array.map(element => {
    return shouldHaveQuotes ? `'${element}'` : String(element);
  });
  
  return `[${formattedElements.join(', ')}]`;
}
